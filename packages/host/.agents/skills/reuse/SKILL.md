---
name: reuse
description: Keys, verifies, shares and bounds the bundles, archives and frames that host commands reuse.
---

# Reuse prepared work

## Key a stored result

Digest every input that can change the bytes.

| Result | Inputs beyond the authored data |
| --- | --- |
| Output of a bundle run in Node | Bundle text, resolved entry path, Node version, platform, architecture and archive format |
| Drawn frame or still | Module, props, passes, output profile, backend, browser, supersampling and SDK identity |

Two identical bundles can read different `__filename` values, so the entry path belongs in the key.

A linked SDK can change without a version or lockfile change. Take its identity from [readProductionSdkIdentity](../../../src/internal/production/imports/readProductionSdkIdentity.ts). Use the `process` scope for a draw and the `production` scope for a validation receipt.

When no evidence identifies the source, such as outside a git checkout, refuse reuse and record no resume key.

## Accept a stored result

Verify the payload's digest and its key before decoding the bytes. When the host answers a hit from the file size alone, the decoder must verify them and be able to force a rebuild.

- Treat a missing or damaged entry of a private cache as a miss and prepare it again.
- Refuse a damaged or mismatched checkpoint in a directory the user selected. Keep its files.
- Verify a replacement completely before it displaces an accepted entry.

Write an entry in place only when its reader turns a torn file into a miss. Otherwise stage and rename it.

## Share work in one host

Give each in-memory store one owner, a byte limit and a release when its host closes. A bundle keyed only by path is valid only while its host is open. Evict it when a caller forces a rebuild.

- Join identical requests in flight. A forced replacement never joins a request that may return the stored entry.
- Run memory-heavy preparations one at a time. Check the store again when a queued one starts.
- Drop a memory fill that began before an invalidation of the store.
- A disconnected client never cancels a shared run. Closing the host does, and waits for the run to settle.

When resuming a checkpoint, open the draw session only at the first frame it lacks.

## Move frames and files

Transfer frames as raw bytes into a buffer of the reserved length, without Base64. Reuse a frame buffer only after every consumer has finished, including each pipe's write callback and the final hash. Never reuse the buffer of a failed or cancelled transfer.

Send each drawn raster to the encoder and the reference decoder together, so the audit needs no second pass over stored frames. Decode independent finished files in parallel.

Hash a film or archive as a stream.

## Verify

Count builds, child starts, draws and page opens through injected hosts.

- An unchanged repeat does none of the work its stored result covers.
- Changing any one keyed input prepares again, and restoring it restores the key.
- Truncated and altered bytes are never decoded as a result.
- Concurrent identical requests prepare once.
- Closing the host stops pending work and empties its memory.
- With more frames in flight than buffers, every consumer receives the exact bytes.
