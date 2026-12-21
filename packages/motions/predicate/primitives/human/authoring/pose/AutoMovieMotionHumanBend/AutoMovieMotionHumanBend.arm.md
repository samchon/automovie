# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.arm

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanReachPreset declaration { type: "preset", preset } for the caller's named elbow preset, with no helper and no computed value; the Motion compiler solves the elbow placement when preparing the reach.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The arm preset function constructs only that literal declaration from its parameter and reaches no solver, fit or renamed internal calculation; the elbow outcome is left to the Motion compiler's reach service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"arm, solve, level, forearmLevel and crossed declare bend policies and crossed-arm operations"` in `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.test.ts` exercises `AutoMovieMotionHumanBend.arm`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.
