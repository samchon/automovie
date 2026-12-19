# src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.createResult

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the performer's body with its range, geometry and quiet-stance checks through src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile for the create query with the rig, profile, anthropometry and optional sex.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBody.createResult returns the result of AutoMovieMotionBodyCompiler.compile and its createHumanBody service; the primitive itself validates nothing and computes no shoulder stance.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBody.createResult declares: Prepares the performer's body with its range, geometry and quiet-stance checks through AutoMovieMotionBodyCompiler.compile and returns the prepared body result with its rig, profile, anthropometry and optional sex, reporting refusals as errors. The public SDK test packages/motions/src/primitives/human/body/AutoMovieMotionHumanBody.test.ts ("create and createResult prepare a body from a canonical rig and carry supplied identity", "createResult refuses unreachable shoulder abduction and create throws its reason") calls createResult on a canonical rig, checks the successful body carries the supplied sex, skeleton size, equal measures, rest points and colliders and that repeated bodies are fresh and deterministic, and checks an unreachable leftUpperArm abduction returns success false, value null and a base finding on leftUpperArm.abduction matching create's thrown RangeError.
