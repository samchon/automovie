# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.armedTravel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Layer the weapon carry over the route from entry through the final hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Locomotion.travel owns the route declaration. Custody.prepareCarry names the weapon and carrying hand.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `weapon-armed-travel` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` walks 2 m ahead over 4 s with a sword in the right hand, and requires the hips over that floor point at `arrive`, the hand still gripping the sword there, and the body ending standing.
