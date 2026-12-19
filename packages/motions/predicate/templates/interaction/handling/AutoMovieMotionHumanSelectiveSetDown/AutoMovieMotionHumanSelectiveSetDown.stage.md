# src/templates/interaction/handling/AutoMovieMotionHumanSelectiveSetDown.ts#AutoMovieMotionHumanSelectiveSetDown.stage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It stages a selective set-down episode as a chain: the free hand pinches the retained item, stows it, pinches the selected item, rests it on the mark at `settled` and releases it, leaving the retained item held.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `AutoMovieMotionHumanChain.subject(input.performer).play` with `src/internal/selective-set-down/prepareHumanSelectiveSetDown.ts#prepareHumanSelectiveSetDown`, which builds grip-on, custody regrip, grip-on and custody place declarations and fixed/length phases bound to the precompiled `SELECTIVE_SET_DOWN` template. The Motion compiler solves the hand, fingers and prop path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSelectiveSetDown.stage: Motion template. It stages a selective set-down episode as a chain: the free hand pinches the retained item, stows it, pinches the selected item, rests it on the mark at `settled` and releases it, leaving the retained item held. The feature case `handling-selective-set-down` in `packages/motions/src/executable/cases/feature/selectiveSetDownFeatures.ts` stages a fixed stock dining table and two 3 cm wooden blocks on its top, `selected` at x -0.2 and `retained` at x -0.3, both at z 0.45. It plays the chain that `stage` returns, with the right hand, each block's `grip`, and the mark 0.05 m along the table's `top`. It requires:

- `retainedGrip`, `selectedGrip`, `settled` and `release` in that order;
- the selected block to move across the floor by more than the site tolerance from the film's start to `settled`, and to stay within it from `settled` to the film's end;
- the retained block to rise by more than the site tolerance from the film's start to its end, so that it is still held.
