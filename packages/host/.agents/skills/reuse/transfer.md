# Transfer frames and media

Send each frame to the encoder and reference decoder together. Give each consumer the raster format it requires.

Reuse a frame buffer only after all consumers finish, including asynchronous writes and hashing. Never reuse it after a failed or canceled transfer.

Test with more frames in flight than reusable buffers. Check that overlapping transfers use distinct storage.

Hash films and archives as streams.
