# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.highFive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It combines a shared `Meeting.share` contact, an `openPalmReturn` or `Reach.arm` goal, a `Hand.shape` and optional `Custody.prepareCarry` on a mutual clock between initiator and responder; `src/internal/partner-contact/playHighFive.ts#playHighFive` builds the phases and effect layers through `performMutual`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playHighFive` helper only maps the meeting kind, hand, prop and optional window through `HIGH_FIVE_KINDS`, `AutoMovieMotionHumanMeeting.share`, `AutoMovieMotionHumanReach.travel` and declaration helpers. The Motion compiler computes the meeting place, approach/transport timing and contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTouch.highFive: Motion template. It combines a shared `Meeting.share` contact, an `openPalmReturn` or `Reach.arm` goal, a `Hand.shape` and optional `Custody.prepareCarry` on a mutual clock between initiator and responder; `src/internal/partner-contact/playHighFive.ts#playHighFive` builds the phases and effect layers through `performMutual`. The feature cases `touch-high-five-high`, `touch-high-five-low`, `touch-high-five-fist` and `touch-high-five-later-arrival` in `packages/motions/src/executable/cases/feature/touchFeatures.ts` play two people 0.6 m apart, face to face, who each stand and then `highFive` the other with `AutoMovieMotionHumanChain.together`. Each requires `a`'s `meet` to come no later than `a`'s `rebound`, `a`'s and `b`'s `meet` to fall on the same second, and both right `palm` sockets (both right `fist` sockets for `fist`) to meet within the shared site tolerance at `meet`. The later-arrival case gives `b` a 2 s stand against `a`'s 0.3 s and also requires the shared `meet` no earlier than second 2.
