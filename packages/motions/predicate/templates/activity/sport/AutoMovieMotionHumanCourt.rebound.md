# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.rebound

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the two-foot rebound with load, gather, flight, grab, touchdown and secure phases, look at ball, overhead palm goals and chin secure; the compiler solves the jump, grab and landing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playCourtRebound, which writes literal defaults and share phases around the aerial course and airtime helper, and builds open-hand goal records from cited rebound keys and radius, without computing the rebound.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.rebound promises a two-foot jump that grabs the ball high at the authored point and brings it down to the chin before landing settles. The feature case `court-rebound` in `packages/motions/src/executable/cases/feature/courtFeatures.ts` plays it for a ball off the board 2.7 m high and 0.8 m ahead, and requires the events `gather`, `takeoff`, `grab`, `touchdown` and `secure` in that order, both feet off the floor at `grab`, and both palms lower at `secure` than at `grab`.
