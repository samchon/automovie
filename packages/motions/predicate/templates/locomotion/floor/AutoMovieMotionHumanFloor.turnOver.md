# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.turnOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Turns a lying body over through floorTurnOver, which declares an AutoMovieMotionHumanBase.lieDown route through the named side posture to the destination, with quarter-turn phase ranges and optional surface, returning the prepared turn.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floorTurnOver builds literal route postures, side time and phase ranges from authored to, via, on, hold and manner data and compiles through prepareFloorBase; the compiler solves the lying roll and surface contact without hidden calculation in the helper.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFloor.turnOver declares: Turns a lying body over through floorTurnOver, which declares an AutoMovieMotionHumanBase.lieDown route through the named side posture to the destination, with quarter-turn phase ranges and optional surface, returning the prepared turn. The public SDK feature cases in packages/motions/src/executable/cases/feature/floorFeatures.ts ("getUp", "lieDown", "floor-lie-still") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.
