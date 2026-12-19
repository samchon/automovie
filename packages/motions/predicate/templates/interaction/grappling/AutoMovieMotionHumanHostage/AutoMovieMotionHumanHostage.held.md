# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.held

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes waiting and held phases that end on the holder's events plus a `Step.follow` body operation anchored to the holder; `src/internal/hostage/playHostageHeld.ts#playHostageHeld` builds the sequence and calls `performLayered`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playHostageHeld` helper only references the holder's `held` and `loosed` events and passes the literal `Step.follow` declaration to `performLayered`; no position or step timing is computed in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanHostage.held` keeps its promise: Motion template. It composes waiting and held phases that end on the holder's events plus a `Step.follow` body operation anchored to the holder; `src/internal/hostage/playHostageHeld.ts#playHostageHeld` builds the sequence and calls `performLayered`. No dedicated valid SDK test in the checkout yet exercises this hostage act through the public SDK; its weapon and hold promises remain reported blockers.
