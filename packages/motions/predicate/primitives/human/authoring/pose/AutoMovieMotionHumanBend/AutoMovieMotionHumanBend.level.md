# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.level

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanReachLevel declaration { type: "level" } for holding the upper arm level as a salute or toast does; the Motion compiler solves it.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBend.level builds only the literal level declaration and reaches no calculation or helper; the compiler produces the level arm pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBend.level declares: Returns the upper-arm level elbow declaration { type: "level" } for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.test.ts ("level holds the upper arm level and forearmLevel holds the forearm level") checks the level declaration, compiles a right-arm reach to a world target, checks the palm reaches within 6 cm and the elbow height stays within 0.03 m of the shoulder height.
