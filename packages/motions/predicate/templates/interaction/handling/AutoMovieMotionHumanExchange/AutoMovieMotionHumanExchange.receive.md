# src/templates/interaction/handling/AutoMovieMotionHumanExchange.ts#AutoMovieMotionHumanExchange.receive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It plays the receiver's role of a prop hand-over, composing meeting-share frames, the receiver's approach, grip contact, carry-to-place stage and `custodyReceive` effect on the mutual clock.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/partner-exchange/playHandover.ts#playHandover` with literal receiver, giver, hand, prop, handle and outcome fields; the helper only declares `Meeting.share`, aimed lengths and `custodyReceive` data through `performMutual`. The Motion compiler solves the reach, grip and take timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanExchange.receive` closes on the offered handle at `gripClosed` and keeps the prop, stops short of a withdrawn offer at `stopped`, and keeps its entry pose when declining. In `packages/motions/src/executable/cases/feature/exchangeFeatures.ts`, the transfer cases `exchange-handover-f-small-m-tall` and `exchange-handover-m-average-m-average` keep the receiver's right-hand grip on the bottle from `gripClosed` to the film's end with the high handle at its grip socket after the giver's release; `exchange-handover-withdrawn` orders `stopped` between the giver's `offered` and `offerEnd` with no receiver grip on the bottle; `exchange-handover-declined` holds the receiver's right grip socket still from the offer to the end, with no grip.
