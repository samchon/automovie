# src/primitives/human/authoring/contact/AutoMovieMotionHumanClearance.ts#AutoMovieMotionHumanClearance.keep

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `keepClear` operation whose properties name the parts to keep off an obstacle, the clearance, and the passage; the Motion compiler owns the clearance check and the body fit that this outcome requires.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and computes no value. It only tags the caller's props as `keepClear`, so no calculation is hidden under a helper, callback or moved compiler file.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanClearance.keep: Motion primitive. It returns the `keepClear` operation whose properties name the parts to keep off an obstacle, the clearance, and the passage; the Motion compiler owns the clearance check and the body fit that this outcome requires. The public SDK test `packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanClearance.test.ts` ("clearance keep keeps the parts, obstacle, gap and passage") exercises `AutoMovieMotionHumanClearance.keep` directly and asserts that clearance keep keeps the parts, obstacle, gap and passage.
