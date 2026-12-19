# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.clinch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It combines both hands' reach-travel lengths, `Grip.on` closures with optional offset, an optional `Force.enter` body lean-under and optional `Balance.keep` into a timed in-place clinch over a partner; `src/internal/clinch/playClinch.ts#playClinch` builds the phases and layers and calls `performLayered`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playClinch` helper only reads authored `clinchPlaces` region/spread data and maps hands through `actWithHand`/`timeWithHand` into `Reach.travel` and `Grip.on` declarations. The Motion compiler solves the arms, partner contact, lean-under and balance; no fit or contact check is calculated here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGrappling.clinch: Motion template. It combines both hands' reach-travel lengths, `Grip.on` closures with optional offset, an optional `Force.enter` body lean-under and optional `Balance.keep` into a timed in-place clinch over a partner; `src/internal/clinch/playClinch.ts#playClinch` builds the phases and layers and calls `performLayered`. The feature cases in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` stand `a` 0.45 m before `b`, face to face, and play a 0.3-second `stand` then `clinch` with grip `plum` on partner `b`, who stands throughout. `grappling-clinch-plum` holds 2 seconds and requires `ready` to come no later than `relax`, `ready` to `relax` to last 2 seconds within the case's clock rounding, and `a`'s left and right palms each to meet `b`'s nape within the region tolerance at `ready`. `grappling-clinch-plum-held-longer` holds 3.5 seconds and requires the same order and a lasting of 3.5 seconds.
