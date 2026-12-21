# src/templates/activity/sport/AutoMovieMotionHumanSwimming.ts#AutoMovieMotionHumanSwimming.butterfly

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The butterfly stroke supplies the duration of the surface bout.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanSwimming.butterfly` forwards `{ kind: "butterfly", water: props.water, count: props.cycles }` to `AutoMovieMotionHumanAquatic.swim`; Chollet et al. V50 stroke cadence, undulation and water drag belong to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Test suite `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanAquatic.test.ts` exercises `AutoMovieMotionHumanSwimming.butterfly` in "each surface technique leaves the swimmer immersed".
