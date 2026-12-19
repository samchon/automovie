# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.thighTrap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the single-support gather, thigh lift, reception and return with a segment deflect on the ball; the compiler solves the stance and ball response.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playThighTrap, which writes literal phase durations and support key postures from the authored beat seconds and postures, plus the segment share target and zero-restitution deflect, without solving the thigh.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSport.thighTrap` keeps its promise: Composes the single-support gather, thigh lift, reception and return with a segment deflect on the ball; the compiler solves the stance and ball response. The namespace SDK cases in `packages/motions/src/executable/cases/feature/golfFeatures.ts` (sport-golf-putt) and `packages/motions/src/executable/cases/feature/relayFeatures.ts` (relayFeatures) and `packages/motions/src/executable/cases/feature/sportFeatures.ts` (sport-step-vault, sport-sliding-tackle, sport-baseball-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
