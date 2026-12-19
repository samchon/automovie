# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.clinch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It combines both hands' reach-travel lengths, `Grip.on` closures with optional offset, an optional `Force.enter` body lean-under and optional `Balance.keep` into a timed in-place clinch over a partner; `src/internal/clinch/playClinch.ts#playClinch` builds the phases and layers and calls `performLayered`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playClinch` helper only reads authored `clinchPlaces` region/spread data and maps hands through `actWithHand`/`timeWithHand` into `Reach.travel` and `Grip.on` declarations. The Motion compiler solves the arms, partner contact, lean-under and balance; no fit or contact check is calculated here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanGrappling.clinch` keeps its promise: Motion template. It combines both hands' reach-travel lengths, `Grip.on` closures with optional offset, an optional `Force.enter` body lean-under and optional `Balance.keep` into a timed in-place clinch over a partner; `src/internal/clinch/playClinch.ts#playClinch` builds the phases and layers and calls `performLayered`. The SDK test coverage in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` (grappling-*) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
