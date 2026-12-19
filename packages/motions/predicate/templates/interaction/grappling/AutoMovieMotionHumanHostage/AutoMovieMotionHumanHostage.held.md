# src/templates/interaction/grappling/AutoMovieMotionHumanHostage.ts#AutoMovieMotionHumanHostage.held

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes waiting and held phases that end on the holder's events plus a `Step.follow` body operation anchored to the holder; `src/internal/hostage/playHostageHeld.ts#playHostageHeld` builds the sequence and calls `performLayered`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playHostageHeld` helper only references the holder's `held` and `loosed` events and passes the literal `Step.follow` declaration to `performLayered`; no position or step timing is computed in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHostage.held: Motion template. It composes waiting and held phases that end on the holder's events plus a `Step.follow` body operation anchored to the holder; `src/internal/hostage/playHostageHeld.ts#playHostageHeld` builds the sequence and calls `performLayered`. The feature case `grappling-hostage-hold` in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` stands `a` 0.45 m behind `b`, both facing the same way; `a` plays `hold` of partner `b` under anchor `hostageHold` and `b` plays `held` of that anchor. It requires `b`'s `held` and `loosed` each to fall on the holder's second within the film's refinement tolerance, after `a`'s `held` has come no later than `a`'s `loosed`. It does not read the follow steps. The case `grappling-hostage-held-without-hold` plays `b`'s `held` of anchor `hostageHold` while `a` only stands, and requires the compiler to refuse it on `of`, naming `hostageHold`.
