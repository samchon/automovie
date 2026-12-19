# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a stationary fork carried by one hand with a knife carried by the other while its blade traces the authored polyline course from `cutStart` to `cutEnd`, decisive at `cutEnd`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/utensil-actions/prepareHumanCutWithKnifeAndFork.ts#prepareHumanCutWithKnifeAndFork`, which only emits literal fork/knife custody carries and the traceAlong path operand from the authored course, path and sides, bound to the precompiled `CUT_WITH_KNIFE_AND_FORK` template. The Motion compiler solves the knife path, fork hold and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork: Motion template. It composes a stationary fork carried by one hand with a knife carried by the other while its blade traces the authored polyline course from `cutStart` to `cutEnd`, decisive at `cutEnd`. The feature case `utensil-cutlery` in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` has an average performer stand 0.3 seconds, close the left hand on a stock fork and the right on a stock table knife by their `grip`s without lifting them from the benches beside those hands, and play `cutWithKnifeAndFork` with the knife's `face` drawn over 0.8 seconds along a path from the origin to (0, -0.01, 0.04) m in a course frame standing at that `face` where it lay. It requires `cutStart` to come no later than `cutEnd`, the knife's `face` site to move from `cutStart` to `cutEnd` by at least the shared site tolerance, the fork's `face` site to stay within that tolerance over the same span, and each hand to grip its utensil at `cutEnd`.
