# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.backwardRoll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls floorRoll with the backward direction, composing the same crouch, tuck, roll and rise phases over Base.roll to return the prepared backward roll.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

backwardRoll supplies only the literal backward direction to floorRoll, which builds the phase ranges and Base.roll declaration and compiles through prepareFloorBase; the compiler resolves the backward roll and ground contact.
