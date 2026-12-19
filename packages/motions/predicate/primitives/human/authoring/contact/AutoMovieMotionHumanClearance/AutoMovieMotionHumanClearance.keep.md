# src/primitives/human/authoring/contact/AutoMovieMotionHumanClearance.ts#AutoMovieMotionHumanClearance.keep

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `keepClear` operation whose properties name the parts to keep off an obstacle, the clearance, and the passage; the Motion compiler owns the clearance check and the body fit that this outcome requires.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and computes no value. It only tags the caller's props as `keepClear`, so no calculation is hidden under a helper, callback or moved compiler file.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanClearance.keep` keeps its promise: Motion primitive. It returns the `keepClear` operation whose properties name the parts to keep off an obstacle, the clearance, and the passage; the Motion compiler owns the clearance check and the body fit that this outcome requires. The keep-clear promise supports the reach and grasp paths exercised by the `reach-low-*` cases in `src/executable/cases/feature/reachFeatures.ts` and the shared clearance bounds in `touchFeatures.ts`; no dedicated clearance case exists yet.
