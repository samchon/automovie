# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared seated heel raise-and-return beats from src/internal/seated-transitions/seatedHeelBounce.ts#seatedHeelBounce for the authored foot, count, cadence and rocker angle.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce calls seatedHeelBounce, which declares the repeated heel rocker stroke, seat support and events from parameters; the Motion compiler solves the rocking foot.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSeatedTransitions.seatedHeelBounce declares: Returns the prepared seated heel raise-and-return beats from src/internal/seated-transitions/seatedHeelBounce.ts#seatedHeelBounce for the authored foot, count, cadence and rocker angle. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
