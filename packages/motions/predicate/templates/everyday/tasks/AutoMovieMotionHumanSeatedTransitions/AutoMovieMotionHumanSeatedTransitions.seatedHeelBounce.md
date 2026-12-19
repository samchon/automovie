# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared seated heel raise-and-return beats from src/internal/seated-transitions/seatedHeelBounce.ts#seatedHeelBounce for the authored foot, count, cadence and rocker angle.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce calls seatedHeelBounce, which declares the repeated heel rocker stroke, seat support and events from parameters; the Motion compiler solves the rocking foot.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `Preserve authored cues and chair support for seated continuations` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.test.ts` drives `AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce` with three left-foot beats at an authored cadence, verifying heelPeak and heelDown ordering and the beat end, the left ball rolling while seat and right-foot supports hold, the heelDown rise cut, and the entered seated base preserved.
