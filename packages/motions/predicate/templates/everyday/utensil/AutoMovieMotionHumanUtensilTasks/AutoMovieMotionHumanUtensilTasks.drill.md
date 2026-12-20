# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.drill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held drill's carry, index trigger drive and bit trace along authored ready/depth points in a work frame, with squeeze, feed, withdraw and release phases, decisive at `fed`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The bit reaches the depth key at the feed boundary. The index pad holds the trigger through withdrawal.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.drill: Motion template. It composes a held drill's carry, index trigger drive and bit trace along authored ready/depth points in a work frame, with squeeze, feed, withdraw and release phases, decisive at `fed`. The feature case `utensil-drill` in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` has an average performer stand 0.3 seconds, close the right hand on the `grip` of a pistol drill with a 2 mm trigger slider without lifting it from the bench beside that hand, and play `drill` with its `tip` bit and `triggerPad` in a work frame standing at the bit, ready at the frame's origin and fed 12 mm along it, squeezing over 0.3 seconds, feeding over 0.6, withdrawing over 0.4 and releasing over 0.2. It requires `feed`, `fed` and `withdrawn` in that order, the drill's `tip` site to move from `feed` to `fed` by at least the shared site tolerance and to be back within that tolerance of its `feed` position at `withdrawn`, and the right hand to grip the drill there.
