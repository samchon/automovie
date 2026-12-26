# src/motion/AutoMovieIngestMotion.ts#AutoMovieIngestMotion.readBvh

## @evidence .agents/skills/contracts/clauses.md#format-decides

The BVH hierarchy and channels, and the caller's scale, basis and mapping, decide the clip.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

`src/internal/motion-import/bvh/readBvhMotion.ts` now requires finite positive `metersPerUnit` and rejects `NaN` or infinite scales, but `FRAME_TIME = 1 / 30` still substitutes a 30 Hz clock with a finding when `Frame Time` is unusable because existing tests (`src/internal/motion-import/bvh/readBvhMotion.test.ts:242`) assert `[0, 1 / 30]` instead of omitting the timed tracks. Repair: take the fallback frame time from the caller or leave out the timed part.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

`FRAME_TIME = 1 / 30` (`src/internal/motion-import/bvh/readBvhMotion.ts`) documents its Biovision BVH 30 Hz default frame rate origin, and the BVH hierarchy and channel conversion follow the Biovision BVH specification.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/motion-import/bvh/readBvhMotion.test.ts` and `recordClip.test.ts` read a rider and a horse. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true

# src/motion/AutoMovieIngestMotion.ts#AutoMovieIngestMotion.readGltf

## @evidence .agents/skills/contracts/clauses.md#format-decides

The glTF animation, hierarchy and the caller's mapping decide the clip.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Non-finite, unordered or missing keys are named and left out.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

glTF 2.0 animation interpolation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/motion-import/bvh/readBvhMotion.test.ts`, `ownClipMap.test.ts`, `prepareClip.test.ts` and `recordClip.test.ts` call it on unrelated rigs. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true

# src/motion/AutoMovieIngestMotion.ts#AutoMovieIngestMotion.readVrma

## @evidence .agents/skills/contracts/clauses.md#format-decides

The VRMA humanoid mapping of the file, a declaration, and its animation decide the clip.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Unmapped bones and unusable channels are named.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

VRMC_vrm_animation and glTF 2.0.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/motion-import/gltf/readVrmaMotion.test.ts` calls it on files with and without mapped bones and translation. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true

# src/motion/AutoMovieIngestMotion.ts#AutoMovieIngestMotion.prepare

## @evidence .agents/skills/contracts/clauses.md#format-decides

The clip and the caller's options decide the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

What cannot be kept is reported.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

SHA-256 over canonical JSON for the content digest.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/motion-import/prepareClip.test.ts`, `recordClip.test.ts`, `ownClipMap.test.ts` and `gltf/readVrmaMotion.test.ts` call it on unrelated clips. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true

# src/motion/AutoMovieIngestMotion.ts#AutoMovieIngestMotion.ownMap

## @evidence .agents/skills/contracts/clauses.md#format-decides

The file's own joints and hierarchy decide the map, with no name table.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings

Joints the clip cannot drive are left out by structure.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A structural identity map; no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-inputs

`src/internal/motion-import/ownClipMap.test.ts` calls it on a crane and a rig with static siblings. Passed in CI `unit (rest)` (job `160235514070`, commit `0c3c9c9833`).

- satisfied: true
