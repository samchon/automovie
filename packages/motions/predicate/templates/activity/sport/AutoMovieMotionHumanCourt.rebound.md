# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.rebound

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the two-foot rebound with load, gather, flight, grab, touchdown and secure phases, look at ball, overhead palm goals and chin secure; the compiler solves the jump, grab and landing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playCourtRebound, which writes literal defaults and share phases around the aerial course and airtime helper, and builds open-hand goal records from cited rebound keys and radius, without computing the rebound.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.rebound: Composes the two-foot rebound with load, gather, flight, grab, touchdown and secure phases, look at ball, overhead palm goals and chin secure; the compiler solves the jump, grab and landing. The public SDK test `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSportTemplates.test.ts` ("court rebound prepares the jump toward the authored rebound point") exercises `AutoMovieMotionHumanCourt.rebound` directly and asserts that court rebound prepares the jump toward the authored rebound point.
