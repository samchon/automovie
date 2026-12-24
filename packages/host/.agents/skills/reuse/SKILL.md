---
name: reuse
description: Supplies identity inputs to the compiler and transfers stored artifacts and frames.
---

# Reuse prepared work

The compiler decides what is reused. The host supplies observations, performs storage and process operations and returns their outcomes.

- Include in an identity everything outside the authored data that can change the result, such as the SDK, Node, platform, browser, backend and output profile. A linked SDK can change without a version or lockfile change, so take its identity from [readProductionSdkIdentity](../../../src/internal/production/imports/readProductionSdkIdentity.ts). Report an identity that cannot be verified, and reuse nothing under it.
- Surface a damaged or mismatched checkpoint in a user directory and preserve its files. Open a saved take whose inputs changed as it is built today and name each change.
- Write an entry in place only when its reader turns a torn file into a miss. Otherwise [publish it](../commands/SKILL.md#publish-a-result).
- Open one compiler database per host. Identical requests share preparation, but a forced replacement never joins a request that may return the stored entry. A disconnected client never cancels a shared run. Closing the host does, and waits for the run to settle.
- Transfer frames as raw bytes, and reuse a frame buffer only after every consumer has finished. Never reuse the buffer of a failed or cancelled transfer.
- Send each drawn raster to the encoder and the reference decoder together, and hash a film or archive as a stream.

## Verify

Count builds, child starts, draws and page opens through injected hosts. Require that an unchanged repeat does none of the work its stored result covers, that truncated and altered bytes are never decoded as a result, and that every consumer receives the exact bytes with more frames in flight than buffers.
