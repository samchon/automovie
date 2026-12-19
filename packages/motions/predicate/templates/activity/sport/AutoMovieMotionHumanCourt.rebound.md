# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.rebound

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the two-foot rebound with load, gather, flight, grab, touchdown and secure phases, look at ball, overhead palm goals and chin secure; the compiler solves the jump, grab and landing.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playCourtRebound, which writes literal defaults and share phases around the aerial course and airtime helper, and builds open-hand goal records from cited rebound keys and radius, without computing the rebound.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCourt.rebound` keeps its promise: Composes the two-foot rebound with load, gather, flight, grab, touchdown and secure phases, look at ball, overhead palm goals and chin secure; the compiler solves the jump, grab and landing. The namespace SDK cases in `packages/motions/src/executable/cases/feature/catchFeatures.ts` (catchFeatures) and `packages/motions/src/executable/cases/feature/courtFeatures.ts` (courtFeatures) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
