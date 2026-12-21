# src/primitives/human/authoring/contact/AutoMovieMotionHumanClearance.ts#AutoMovieMotionHumanClearance.keep

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns the `keepClear` operation whose properties name the parts to keep off an obstacle, the clearance, and the passage; the Motion compiler owns the clearance check and the body fit that this outcome requires.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and computes no value. It only tags the caller's props as `keepClear`, so no calculation is hidden under a helper, callback or moved compiler file.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test `"keep holds the named parts the authored gap behind a surface that cuts the standing chest while the body is at it, and lets the body stand again after, for any body and gap"` in `packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanClearance.test.ts` plays `AutoMovieMotionHumanClearance.keep` on `m-average` and `f-small` at 0.02 m and 0.06 m gaps through `AutoMovieCompiler.motion.prepare`. The test currently fails with `motion.clearance` `kind: "service"` (`"This passage needs a different obstacle representation."`).
