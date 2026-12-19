# src/templates/interaction/handling/AutoMovieMotionHumanExchange.ts#AutoMovieMotionHumanExchange.handOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays the giver's role of a prop hand-over at a shared waist-height meeting, composing the giver's approach, offer contact, release and `custodyGive` effect on a mutual clock with the partner.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/partner-exchange/playHandover.ts#playHandover` with literal role and cast fields; that helper builds `AutoMovieMotionHumanMeeting.share` frames, agreed phase lengths and a `custodyGive` declaration through `performMutual`. The Motion compiler solves the meeting, reach, grip and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanExchange.handOver` holds the offered bottle at `offered` and, by its outcome, lets go after the receiver's grip or keeps it. In `packages/motions/src/executable/cases/feature/exchangeFeatures.ts`, the transfer cases `exchange-handover-f-small-m-tall` and `exchange-handover-m-average-m-average` order the receiver's `gripClosed` before the giver's `release`, keep both right hands on the bottle between them, leave the giver's hand empty and hanging by the film's end and the high handle in the receiver's grip after the release; `exchange-handover-withdrawn` and `exchange-handover-declined` order `offered`, the receiver's answer and `offerEnd`, and keep the bottle in the giver's grip from the offer to the end while the receiver never grips it.
