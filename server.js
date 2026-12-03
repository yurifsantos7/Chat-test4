const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http, {
    maxHttpBufferSize: 1e7 // Limite de 10MB para envio de imagens e avatares
});

app.use(express.static(__dirname));

let users = {};

io.on('connection', (socket) => {
    console.log('Utilizador conectado:', socket.id);

    socket.on('user login', (userData) => {
        users[socket.id] = {
            id: socket.id,
            name: userData.name,
            avatar: userData.avatar || 'https://via.placeholder.com/40'
        };
        
        // Envia a lista atualizada para todos os clientes conectados
        io.emit('update users', Object.values(users));
        
        socket.broadcast.emit('chat message', {
            name: 'Sistema',
            text: `${userData.name} entrou no chat.`,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            system: true
        });
    });

    socket.on('chat message', (data) => {
        io.emit('chat message', {
            id: socket.id,
            name: data.name,
            avatar: data.avatar,
            text: data.text,
            image: data.image || null,
            time: data.time
        });
    });

    socket.on('private message', (data) => {
        const targetSocketId = data.to;
        const privateData = {
            fromId: socket.id,
            toId: targetSocketId,
            name: data.name,
            avatar: data.avatar,
            text: data.text,
            image: data.image || null,
            time: data.time,
            isPrivate: true
        };
        
        socket.to(targetSocketId).emit('private message', privateData);
        socket.emit('private message', privateData);
    });

    socket.on('disconnect', () => {
        if (users[socket.id]) {
            const disconnectedUser = users[socket.id].name;
            delete users[socket.id];
            io.emit('update users', Object.values(users));
            io.emit('chat message', {
                name: 'Sistema',
                text: `${disconnectedUser} saiu do chat.`,
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                system: true
            });
        }
        console.log('Utilizador desconectado:', socket.id);
    });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});

