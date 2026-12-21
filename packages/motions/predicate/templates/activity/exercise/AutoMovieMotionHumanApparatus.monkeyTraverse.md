# src/templates/activity/exercise/AutoMovieMotionHumanApparatus.ts#AutoMovieMotionHumanApparatus.monkeyTraverse

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Crosses a fixed rope with hands and hooked feet through apparatusMonkeyTraverse, pairing AutoMovieMotionHumanBase.prepareRopeTraverse for the monkey style with its clock and traversing phase to return the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

apparatusMonkeyTraverse only selects the literal traverse kind and monkey style for prepareRopeTraverse, which builds the climb and clock declarations, and then binds them to its human motion law declaration compiled by `compiler.motion.prepare`; the compiler computes the hang, grips and foot hooks.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanApparatus.monkeyTraverse` mounts a standing performer onto a fixed level rope and crosses it with alternating hand grips and hooked feet while all four terminal stations remain on the bar, replaying deterministically with a longer `along` taking longer; its test `monkeyTraverse mounts a level rope, supports hands and hooks, and refuses invalid entries` in `packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanApparatus.test.ts` specifies those outcomes plus refusals for a tilted bar, unfixed rope, zero `along`, and hanging-on-standing entry, while recording the compiler diagnostic `stances: the held stations or surfaces cannot be certified at 1.391667 s`.
