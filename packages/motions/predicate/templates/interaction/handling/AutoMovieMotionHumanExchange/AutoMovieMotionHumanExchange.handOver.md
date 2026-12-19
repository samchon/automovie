# src/templates/interaction/handling/AutoMovieMotionHumanExchange.ts#AutoMovieMotionHumanExchange.handOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays the giver's role of a prop hand-over at a shared waist-height meeting, composing the giver's approach, offer contact, release and `custodyGive` effect on a mutual clock with the partner.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/partner-exchange/playHandover.ts#playHandover` with literal role and cast fields; that helper builds `AutoMovieMotionHumanMeeting.share` frames, agreed phase lengths and a `custodyGive` declaration through `performMutual`. The Motion compiler solves the meeting, reach, grip and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanExchange.handOver: Motion template. It plays the giver's role of a prop hand-over at a shared waist-height meeting, composing the giver's approach, offer contact, release and `custodyGive` effect on a mutual clock with the partner. The concrete case `exchange-handover-f-small-m-tall` in `packages/motions/src/executable/cases/feature/exchangeFeatures.ts` exercises `AutoMovieMotionHumanExchange.handOver` through the public motion composition.
