---
name: reuse
description: Supplies identity inputs to the compiler and transfers stored artifacts and frames.
---

# Reuse prepared work

Under [compiler ownership](../../../../../.agents/skills/project/SKILL.md#compiler-ownership), the host supplies observations, performs storage and process operations and returns their outcomes.

## Supply identity inputs

| Result | Inputs beyond the authored data |
| --- | --- |
| Output of a bundle run in Node | Bundle text, resolved entry path, Node version, platform, architecture and archive format |
| Drawn frame or still | Module, props, passes, output profile, backend, browser, supersampling and SDK identity |

A linked SDK can change without a version or lockfile change. Take its identity from [readProductionSdkIdentity](../../../src/internal/production/imports/readProductionSdkIdentity.ts). Use the `process` scope for a draw and the `production` scope for a validation receipt.

Report an unavailable source identity outside a git checkout. Require the compiler to decline reuse and withhold a resume key when identity is unverified.

## Accept a stored result

Provide the observed digest, stored identity and requested scope to the compiler before decoding. Then follow the compiler's decision:

- For a missing or damaged private entry, execute the issued preparation plan.
- For a damaged or mismatched checkpoint in a user directory, surface the refusal and preserve its files.
- For a saved take whose inputs changed, open it as it is built today and name each change.

Write an entry in place only when its reader turns a torn file into a miss. Otherwise publish it as [Publish a result](../commands/SKILL.md#publish-a-result) describes.

## Share work in one host

Open one compiler database per host and release it on close. Supply byte limits and forced rebuild requests to its owner.

Verify through host operations that the compiler follows the [store rules](../../../../../.agents/skills/optimization/reuse.md#change-an-input) and that:

- Identical requests share preparation. A forced replacement never joins a request that may return the stored entry.
- Under a single preparation slot, queued preparations recheck availability when they start.
- A disconnected client never cancels a shared run. Closing the host does, and waits for the run to settle.

When resuming a checkpoint, open the draw session only for the first frame the compiler requests.

## Move frames and files

Transfer frames as raw bytes into a buffer of the reserved length, without Base64. Reuse a frame buffer only after every consumer has finished, including each pipe's write callback and the final hash. Never reuse the buffer of a failed or cancelled transfer.

Send each drawn raster to the encoder and the reference decoder together, so the audit needs no second pass over stored frames. Decode independent finished files in parallel.

Hash a film or archive as a stream.

## Verify

Count builds, child starts, draws and page opens through injected hosts. Require that an unchanged repeat does none of the work its stored result covers, that truncated and altered bytes are never decoded as a result, and that every consumer receives the exact bytes with more frames in flight than buffers.
