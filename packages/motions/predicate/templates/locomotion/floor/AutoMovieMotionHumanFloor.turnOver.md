# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.turnOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Turns a lying body over through floorTurnOver, which declares an AutoMovieMotionHumanBase.lieDown route through the named side posture to the destination, with quarter-turn phase ranges and optional surface, returning the prepared turn.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floorTurnOver builds literal route postures, side time and phase ranges from authored to, via, on, hold and manner data and compiles through prepareFloorBase; the compiler solves the lying roll and surface contact without hidden calculation in the helper.
