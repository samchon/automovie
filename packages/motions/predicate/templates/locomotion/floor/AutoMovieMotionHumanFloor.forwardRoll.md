# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.forwardRoll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls floorRoll with the forward direction, composing a crouch, tuck, roll and rise around an AutoMovieMotionHumanBase.roll to return the prepared roll.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

forwardRoll forwards the context and literal forward direction to floorRoll, which declares phase ranges and a Base.roll operation from authored direction and compiles through prepareFloorBase; the compiler computes the roll trajectory and contacts.
