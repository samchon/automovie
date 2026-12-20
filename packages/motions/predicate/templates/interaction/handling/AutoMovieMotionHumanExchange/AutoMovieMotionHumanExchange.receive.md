# src/templates/interaction/handling/AutoMovieMotionHumanExchange.ts#AutoMovieMotionHumanExchange.receive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The transfer binds the named handle and a carry target to the receiving hand. A declined offer has no receiving reach.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanExchange.receive binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanExchange.receive` closes on the offered handle at `gripClosed` and keeps the prop, stops short of a withdrawn offer at `stopped`, and keeps its entry pose when declining. In `packages/motions/src/executable/cases/feature/exchangeFeatures.ts`, the transfer cases `exchange-handover-f-small-m-tall` and `exchange-handover-m-average-m-average` keep the receiver's right-hand grip on the bottle from `gripClosed` to the film's end with the high handle at its grip socket after the giver's release; `exchange-handover-withdrawn` orders `stopped` between the giver's `offered` and `offerEnd` with no receiver grip on the bottle; `exchange-handover-declined` holds the receiver's right grip socket still from the offer to the end, with no grip.
