# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.bind

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Hold the parry on its line for the authored bind interval.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanStrike.bind` re-tags `parry(p)` with `name: 'bind'`, emitting `Custody.tool` and a live-tracked `Reach.arm` blade-axis goal over `strokeStart` and `stroke` without solving blade engagement forces.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `weapon-strike-bind` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` binds on the high outside line as a drill with a sword taken in the right hand and requires `strokeStart` before `stroke` and the hand still gripping the sword at `stroke`.
