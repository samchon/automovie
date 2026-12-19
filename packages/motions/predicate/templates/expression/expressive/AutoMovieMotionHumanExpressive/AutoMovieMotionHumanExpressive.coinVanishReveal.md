# src/templates/expression/expressive/AutoMovieMotionHumanExpressive.ts#AutoMovieMotionHumanExpressive.coinVanishReveal

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared coin-vanish reveal from src/internal/expressive/expressiveCoinVanishReveal.ts#expressiveCoinVanishReveal, composing the retained coin grip with the empty hand's opening, display and recovery digit sequence and cited timing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanExpressive.coinVanishReveal delegates to expressiveCoinVanishReveal, which builds the held-coin contact, digit pose keys and phase declarations from authored shapes and seconds; the Motion compiler solves the finger poses and clearance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanExpressive.coinVanishReveal declares: Returns the prepared coin-vanish reveal from src/internal/expressive/expressiveCoinVanishReveal.ts#expressiveCoinVanishReveal, composing the retained coin grip with the empty hand's opening, display and recovery digit sequence and cited timing. The public SDK test packages/motions/src/templates/expression/expressive/AutoMovieMotionHumanExpressive.test.ts ("expressive plan", "Exercise the fingerspelling, wall mime and coin reveal templates") exercises this behavior through the public SDK and checks the compiled result.
