# src/templates/interaction/handling/AutoMovieMotionHumanExchange.ts#AutoMovieMotionHumanExchange.handOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays the giver's role of a prop hand-over at a shared waist-height meeting, composing the giver's approach, offer contact, release and `custodyGive` effect on a mutual clock with the partner.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/partner-exchange/playHandover.ts#playHandover` with literal role and cast fields; that helper builds `AutoMovieMotionHumanMeeting.share` frames, agreed phase lengths and a `custodyGive` declaration through `performMutual`. The Motion compiler solves the meeting, reach, grip and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanExchange.handOver` keeps its promise: Motion template. It plays the giver's role of a prop hand-over at a shared waist-height meeting, composing the giver's approach, offer contact, release and `custodyGive` effect on a mutual clock with the partner. The SDK cases `exchange-handover-f-small-m-tall` and `exchange-handover-m-average-m-average` in `packages/motions/src/executable/cases/feature/exchangeFeatures.ts` exercise the giver's offer, the receiver closing before the giver's release, the emptied giver hand and the shared motion bounds of joint limits, clearance, continuity and determinism.
