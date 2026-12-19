# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared seated heel raise-and-return beats from src/internal/seated-transitions/seatedHeelBounce.ts#seatedHeelBounce for the authored foot, count, cadence and rocker angle.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce calls seatedHeelBounce, which declares the repeated heel rocker stroke, seat support and events from parameters; the Motion compiler solves the rocking foot.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce` rocks one heel about its planted ball for the authored count and cadence, keeps the seat and other foot supported, preserves the entered seated base and opens rise and repeat cuts at `heelDown`; its test `Preserve authored cues and chair support for seated continuations` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.test.ts` verifies heelPeak and heelDown cues and durations, left-foot ball bearing through the beats, seat and right-foot support, the heelDown cut and the preserved base.
