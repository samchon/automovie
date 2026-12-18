# src/templates/locomotion/walking/AutoMovieMotionHumanJumping.ts#AutoMovieMotionHumanJumping.jump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Forwards the jump action to performJump, which composes takeoff, arc or rotate, and land on one clock and returns the prepared result type.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

performJump builds the flight course and phase declarations from authored options and compiles the composition through prepareBuiltinMotion and AutoMovieMotionCompiler, while declareJumpTurns and floorPoint only build turn and world-target declarations and the JUMP constants hold data.
