# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.forearmLevel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanReachForearmLevel declaration { type: "forearmLevel" } citing Nolte's rowing description for the level forearm with elbow out; the Motion compiler solves the arm.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBend.forearmLevel contains only that literal declaration with no helper call, leaving the forearm pose to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBend.forearmLevel declares: Returns the forearm level elbow declaration { type: "forearmLevel" } for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.test.ts ("level holds the upper arm level and forearmLevel holds the forearm level") checks the forearmLevel declaration, compiles a right-arm reach to a world target, checks the palm reaches within 6 cm and the elbow height stays within 0.03 m of the wrist height.
