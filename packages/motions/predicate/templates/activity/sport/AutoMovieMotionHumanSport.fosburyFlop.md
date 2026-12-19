# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.fosburyFlop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the high-jump takeoff, twisted arching flight over the bar, cushion landing on the mat and bar clearance over flight; the compiler solves the launch, flight and landing contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playLaunchedFall, which writes literal twist and somersault signs from the authored twist choice and arrival land and clearance declarations from mat, bar, frequency and travel, without computing the jump.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSport.fosburyFlop` keeps its promise: Composes the high-jump takeoff, twisted arching flight over the bar, cushion landing on the mat and bar clearance over flight; the compiler solves the launch, flight and landing contacts. The SDK test coverage in `packages/motions/src/executable/cases/feature/sportFieldFeatures.ts` (sport-high-jump) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
