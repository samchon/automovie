# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.highFive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It combines a shared `Meeting.share` contact, an `openPalmReturn` or `Reach.arm` goal, a `Hand.shape` and optional `Custody.prepareCarry` on a mutual clock between initiator and responder; `src/internal/partner-contact/playHighFive.ts#playHighFive` builds the phases and effect layers through `performMutual`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playHighFive` helper only maps the meeting kind, hand, prop and optional window through `HIGH_FIVE_KINDS`, `AutoMovieMotionHumanMeeting.share`, `AutoMovieMotionHumanReach.travel` and declaration helpers. The Motion compiler computes the meeting place, approach/transport timing and contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanTouch.highFive` keeps its promise: Motion template. It combines a shared `Meeting.share` contact, an `openPalmReturn` or `Reach.arm` goal, a `Hand.shape` and optional `Custody.prepareCarry` on a mutual clock between initiator and responder; `src/internal/partner-contact/playHighFive.ts#playHighFive` builds the phases and effect layers through `performMutual`. The SDK test coverage in `packages/motions/src/executable/cases/feature/touchFeatures.ts` (touch-high-five-later-arrival) and `packages/motions/src/internal/action-placement/prepareAgain.test.ts` (partner-agreed meeting actions skip redundant settlement re-preparation and agree on contact time) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
