# src/primitives/human/body/AutoMovieMotionHumanBody.ts#AutoMovieMotionHumanBody.create

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Prepares the performer's body through its own createResult wrapper over src/compiler/AutoMovieMotionBodyCompiler.ts#AutoMovieMotionBodyCompiler.compile and returns the prepared body or throws a RangeError for a refused quiet stance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBody.create calls AutoMovieMotionHumanBody.createResult, which delegates body construction to the Motion compiler's create service; the wrapper only turns the compiler finding into a RangeError or returns its value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBody.create declares: Prepares the performer's body from a skeleton, profile and anthropometry through its createResult wrapper and returns the prepared body or throws the refusal's RangeError. The public SDK test packages/motions/src/primitives/human/body/AutoMovieMotionHumanBody.test.ts ("create and createResult prepare a body from a canonical rig and carry supplied identity", "createResult refuses unreachable shoulder abduction and create throws its reason") calls create and createResult on a canonical rig, checks both carry the supplied sex, skeleton size, equal measures and populated rest and colliders, verifies fresh deterministic bodies, and checks an unreachable shoulder abduction refusal throws RangeError carrying the createResult reason.
