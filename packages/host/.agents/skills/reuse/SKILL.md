---
name: reuse
description: Supplies identity inputs to the compiler and transfers stored artifacts and frames.
---

# Reuse prepared work

- Include in an identity everything outside the authored data that can change the result, such as the SDK, Node, platform, browser, backend and output profile. A linked SDK can change without a version or lockfile change, so take its identity from [readProductionSdkIdentity](../../../src/internal/production/imports/readProductionSdkIdentity.ts). Reuse nothing under an identity that cannot be verified, and say so.
- Preserve the files of a damaged checkpoint in a user directory and report it. Open a saved take whose inputs changed as it is built today, and name each change.
- Write an entry in place only when its reader turns a torn file into a miss. Otherwise [publish it](../commands/SKILL.md).
- Open one compiler database per host. A forced replacement never joins a request that may return the stored entry. A disconnected client never cancels a shared run. Closing the host does, and waits for the run to settle.
- Reuse a frame buffer only after every consumer has finished, and never after a failed or cancelled transfer. Test with more frames in flight than buffers.
- Send each raster to the encoder and the reference decoder together, and hash a film or archive as a stream.
