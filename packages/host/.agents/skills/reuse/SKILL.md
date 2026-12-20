---
name: reuse
description: Supplies identity evidence to the compiler and transfers authorized artifacts and frames.
---

# Reuse prepared work

The [compiler](../../../../../.agents/skills/project/SKILL.md#compiler-ownership) owns identity, invalidation, admission, scheduling and reuse. The host supplies observations, performs storage and process operations and returns their outcomes. Never implement a second lookup policy behind an SDK wrapper.

## Supply identity evidence

| Result | Inputs beyond the authored data |
| --- | --- |
| Output of a bundle run in Node | Bundle text, resolved entry path, Node version, platform, architecture and archive format |
| Drawn frame or still | Module, props, passes, output profile, backend, browser, supersampling and SDK identity |

Include the resolved path because identical bundles can read different `__filename` values.

A linked SDK can change without a version or lockfile change. Take its identity from [readProductionSdkIdentity](../../../src/internal/production/imports/readProductionSdkIdentity.ts). Use the `process` scope for a draw and the `production` scope for a validation receipt.

Report unavailable source evidence outside a git checkout. Require the compiler to decline reuse and withhold a resume key when identity is unverified.

## Accept a stored result

Provide the observed digest, stored identity and requested scope to the compiler before decoding. Size alone cannot authorize a read. Check both compiler decisions.

- For a missing or damaged private entry, execute the issued preparation plan.
- For a damaged or mismatched checkpoint in a user directory, surface the refusal and preserve its files.

Write an entry in place only when its reader turns a torn file into a miss. Otherwise stage and rename it.

## Share work in one host

Open one compiler database per host and release it on close. Supply byte limits and forced rebuild requests to its owner. A path-only bundle identity expires when the host closes or a rebuild is forced. Verify the compiler's behavior through host operations.

- Identical requests share preparation. A forced replacement never joins a request that may return the stored entry.
- Under a single preparation slot, queued preparations recheck availability when they start.
- An invalidated result cannot populate a newer revision.
- A disconnected client never cancels a shared run. Closing the host does, and waits for the run to settle.

When resuming a checkpoint, open the draw session only for the first frame the compiler requests.

## Move frames and files

Transfer frames as raw bytes into a buffer of the reserved length, without Base64. Reuse a frame buffer only after every consumer has finished, including each pipe's write callback and the final hash. Never reuse the buffer of a failed or cancelled transfer.

Send each drawn raster to the encoder and the reference decoder together, so the audit needs no second pass over stored frames. Decode independent finished files in parallel.

Hash a film or archive as a stream.

## Verify

Count builds, child starts, draws and page opens through injected hosts.

- An unchanged repeat does none of the work its stored result covers.
- Truncated and altered bytes are never decoded as a result.
- Concurrent identical requests prepare once.
- Closing the host stops pending work and empties its memory.
- With more frames in flight than buffers, every consumer receives the exact bytes.
