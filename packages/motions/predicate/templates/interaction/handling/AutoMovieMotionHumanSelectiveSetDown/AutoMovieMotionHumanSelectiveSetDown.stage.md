# src/templates/interaction/handling/AutoMovieMotionHumanSelectiveSetDown.ts#AutoMovieMotionHumanSelectiveSetDown.stage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It stages a selective set-down episode as a chain: the free hand pinches the retained item, stows it, pinches the selected item, rests it on the mark at `settled` and releases it, leaving the retained item held.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `AutoMovieMotionHumanChain.subject(input.performer).play` with `src/internal/selective-set-down/prepareHumanSelectiveSetDown.ts#prepareHumanSelectiveSetDown`, which builds grip-on, custody regrip, grip-on and custody place declarations and fixed/length phases bound to the precompiled `SELECTIVE_SET_DOWN` template. The Motion compiler solves the hand, fingers and prop path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSelectiveSetDown.stage: Motion template. It stages a selective set-down episode as a chain: the free hand pinches the retained item, stows it, pinches the selected item, rests it on the mark at `settled` and releases it, leaving the retained item held. The concrete case `handling-selective-set-down` in `packages/motions/src/executable/cases/feature/selectiveSetDownFeatures.ts` exercises `AutoMovieMotionHumanSelectiveSetDown.stage` through the public motion composition.
