# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.arm

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanReachPreset declaration { type: "preset", preset } for the caller's named elbow preset, with no helper and no computed value; the Motion compiler solves the elbow placement when preparing the reach.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The arm preset function constructs only that literal declaration from its parameter and reaches no solver, fit or renamed internal calculation; the elbow outcome is left to the Motion compiler's reach service.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBend.arm declares: Returns the IAutoMovieMotionHumanReachPreset declaration { type: "preset", preset } for the caller's named elbow preset, with no helper and no computed value; the Motion compiler solves the elbow placement when preparing the reach. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
