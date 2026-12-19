# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.solve

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanReachStrain declaration { type: "strain" } asking the Motion compiler to choose the elbow bend that strains the arm least.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBend.solve constructs only the literal strain tag with no arguments or helpers; every bend placement and strain evaluation belongs to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBend.solve declares: Returns the IAutoMovieMotionHumanReachStrain declaration { type: "strain" } asking the Motion compiler to choose the elbow bend that strains the arm least. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
