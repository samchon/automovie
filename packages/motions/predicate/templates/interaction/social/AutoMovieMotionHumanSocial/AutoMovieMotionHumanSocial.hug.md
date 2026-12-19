# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.hug

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record for a criss-cross hug casting roles `one` and `other`, each performing the `touch` action to the other's upper and lower back with a palm hold. The record states the action names and parameter mapping for a chain's `together` cast.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/hug.ts#hug`, which builds the record and its role `act` callback with literal region, hand, effector and kind data; no pose or contact is computed, and the Motion compiler later executes the registered touch action.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.hug` keeps its promise: Motion template. It returns a mutual record for a criss-cross hug casting roles `one` and `other`, each performing the `touch` action to the other's upper and lower back with a palm hold. The record states the action names and parameter mapping for a chain's `together` cast. The SDK test coverage in `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-*) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
