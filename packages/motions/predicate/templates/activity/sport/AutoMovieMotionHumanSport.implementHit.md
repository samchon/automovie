# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.implementHit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the address, ready and impact phases of a two-handed implement stroke with trunk lean, optional trunk turn, lead arm strike, support grip and ball impact; the compiler solves the stroke, grip and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playImplementHit, which writes literal phase durations, trunk turns and lean from authored fields plus support site and freedom references, without computing the swing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSport.implementHit` keeps its promise: Composes the address, ready and impact phases of a two-handed implement stroke with trunk lean, optional trunk turn, lead arm strike, support grip and ball impact; the compiler solves the stroke, grip and contact. The SDK test coverage in `packages/motions/src/executable/cases/feature/golfFeatures.ts` (sport-golf-putt) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
