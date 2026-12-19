# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.hug

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record for a criss-cross hug casting roles `one` and `other`, each performing the `touch` action to the other's upper and lower back with a palm hold. The record states the action names and parameter mapping for a chain's `together` cast.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/hug.ts#hug`, which builds the record and its role `act` callback with literal region, hand, effector and kind data; no pose or contact is computed, and the Motion compiler later executes the registered touch action.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.hug: Motion template. It returns a mutual record for a criss-cross hug casting roles `one` and `other`, each performing the `touch` action to the other's upper and lower back with a palm hold. The record states the action names and parameter mapping for a chain's `together` cast. The feature case `social-hug` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` casts `a` and `b`, 0.45 m apart face to face, through the record with `AutoMovieMotionHumanChain.together` and `AutoMovieMotionHumanTouch.touch` for both roles. It requires `a`'s `ready` to come no later than `a`'s `relax`, and `a`'s right palm to meet `b`'s upper back and `a`'s left palm `b`'s lower back within the shared site tolerance from `ready` to `relax`. It does not read `b`'s hands or the hold's length.
