# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.solve

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanReachStrain declaration { type: "strain" } asking the Motion compiler to choose the elbow bend that strains the arm least.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBend.solve constructs only the literal strain tag with no arguments or helpers; every bend placement and strain evaluation belongs to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"arm, solve, level, forearmLevel and crossed declare bend policies and crossed-arm operations"` in `packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.test.ts` exercises `AutoMovieMotionHumanBend.solve`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.
