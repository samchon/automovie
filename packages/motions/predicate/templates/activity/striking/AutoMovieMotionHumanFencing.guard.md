# src/templates/activity/striking/AutoMovieMotionHumanFencing.ts#AutoMovieMotionHumanFencing.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Move the blade shoulder to the guard frame at stroke and retain the frame through the hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Custody.move takes two keys for the same blade frame. The compiler reads the entered grip and fits the arms.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `weapon-guard-low-then-high` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` takes the low guard for 1 s and then the high guard with a sword in the right hand, and requires the low guard before the high one, the sword's point higher at the high guard's `stroke` than at the low one's, and the hand still gripping the sword in the high guard. The adjacent fencing replay also checks the blade frame, the armed flinch and refusal of a grip in the wrong hand.
