---
name: reuse
description: Supplies identity inputs to the compiler and transfers stored artifacts and frames.
---

# Reuse prepared work

- Include every external input that can change the result in its identity, such as SDK, Node, platform, browser, backend and output profile. Use [readProductionSdkIdentity](../../../src/internal/production/imports/readProductionSdkIdentity.ts) because a linked SDK can change without a version or lockfile change. Report unverifiable identities and reuse nothing under them.
- Report damaged checkpoints and preserve their files in a user directory. When a saved take's inputs change, open it with current inputs and name each change.
- Write an entry in place only when its reader turns a torn file into a miss. Otherwise [publish it](../commands/SKILL.md).
- Open one compiler database per host. Never join a forced replacement to a request that may return the stored entry. Keep shared runs alive on client disconnect. On host shutdown, cancel them and wait for them to settle. Track loaded-module digests per command session, or record them only to mirror Node's own module cache.
- Reuse a frame buffer only after every consumer has finished, and never after a failed or canceled transfer. Test with more frames in flight than buffers.
- Send each raster to the encoder and the reference decoder together, and hash a film or archive as a stream.
