# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.level

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanReachLevel declaration { type: "level" } for holding the upper arm level as a salute or toast does; the Motion compiler solves it.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBend.level builds only the literal level declaration and reaches no calculation or helper; the compiler produces the level arm pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBend.level declares: Returns the IAutoMovieMotionHumanReachLevel declaration { type: "level" } for holding the upper arm level as a salute or toast does; the Motion compiler solves it. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
