# src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.ts#AutoMovieMotionHumanBend.forearmLevel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanReachForearmLevel declaration { type: "forearmLevel" } citing Nolte's rowing description for the level forearm with elbow out; the Motion compiler solves the arm.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanBend.forearmLevel contains only that literal declaration with no helper call, leaving the forearm pose to the Motion compiler.
