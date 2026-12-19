# src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.fingerspell

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared one-handed fingerspelling from src/internal/expressive/expressiveFingerspell.ts#expressiveFingerspell, composing the entered raised hand with the authored letter digit keys, approach and recovery phases and cited keyed sequence timing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanExpressive.fingerspell delegates to expressiveFingerspell, which emits the digit key declarations and spelling clock from the caller's handshapes and seconds; the Motion compiler poses the hand and checks cross-digit clearance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanExpressive.fingerspell declares: Returns the prepared one-handed fingerspelling from src/internal/expressive/expressiveFingerspell.ts#expressiveFingerspell, composing the entered raised hand with the authored letter digit keys, approach and recovery phases and cited keyed sequence timing. The public SDK test packages/motions/src/templates/expression/expressive/AutoMovieMotionHumanExpressive.test.ts ("expressive plan", "Exercise the fingerspelling, wall mime and coin reveal templates") exercises this behavior through the public SDK and checks the compiled result.
