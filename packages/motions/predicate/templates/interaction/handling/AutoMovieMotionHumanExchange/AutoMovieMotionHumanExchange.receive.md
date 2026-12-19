# src/templates/interaction/handling/AutoMovieMotionHumanExchange.ts#AutoMovieMotionHumanExchange.receive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays the receiver's role of a prop hand-over, composing meeting-share frames, the receiver's approach, grip contact, carry-to-place stage and `custodyReceive` effect on the mutual clock.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/partner-exchange/playHandover.ts#playHandover` with literal receiver, giver, hand, prop, handle and outcome fields; the helper only declares `Meeting.share`, aimed lengths and `custodyReceive` data through `performMutual`. The Motion compiler solves the reach, grip and take timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanExchange.receive` keeps its promise: Motion template. It plays the receiver's role of a prop hand-over, composing meeting-share frames, the receiver's approach, grip contact, carry-to-place stage and `custodyReceive` effect on the mutual clock. The SDK cases `exchange-handover-f-small-m-tall` and `exchange-handover-m-average-m-average` in `packages/motions/src/executable/cases/feature/exchangeFeatures.ts` exercise the receiver closing on the offered grip before the giver releases, keeping the bottle after release and the shared motion bounds of joint limits, clearance, continuity and determinism.
