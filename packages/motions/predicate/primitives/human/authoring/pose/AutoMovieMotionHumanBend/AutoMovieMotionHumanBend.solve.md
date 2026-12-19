# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.solve

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanReachStrain declaration { type: "strain" } asking the Motion compiler to choose the elbow bend that strains the arm least.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBend.solve constructs only the literal strain tag with no arguments or helpers; every bend placement and strain evaluation belongs to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBend.solve declares: Returns the strain-minimizing elbow declaration { type: "strain" } for the Motion compiler to solve. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.test.ts ("solve places the elbow at a feasible least-strain bend that reaches the goal") checks solve returns the strain declaration, compiles a right-arm reach to a world target and checks the palm lands within 6 cm with finite elbow coordinates, and checks a repeated compile places the elbow identically.
