# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.held

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes waiting and held phases that end on the holder's events plus a `Step.follow` body operation anchored to the holder; `src/internal/hostage/playHostageHeld.ts#playHostageHeld` builds the sequence and calls `performLayered`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playHostageHeld` helper only references the holder's `held` and `loosed` events and passes the literal `Step.follow` declaration to `performLayered`; no position or step timing is computed in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHostage.held: Motion template. It composes waiting and held phases that end on the holder's events plus a `Step.follow` body operation anchored to the holder; `src/internal/hostage/playHostageHeld.ts#playHostageHeld` builds the sequence and calls `performLayered`. The public SDK test `packages/motions/src/templates/interaction/grappling/AutoMovieMotionHumanHostage.test.ts` ("hostage held refuses an unknown holder anchor") exercises `AutoMovieMotionHumanHostage.held` directly and asserts that hostage held refuses an unknown holder anchor.
