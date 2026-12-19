# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.goalkeeperDive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the push-off, sagittal turning flight and side slide arrival on the ground; the compiler solves the dive launch, airborne turn and contact stop.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playGroundDefense, which writes a literal quarter somersault sign from the authored side and a slide arrival request using side, feet and friction, without computing the dive.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSport.goalkeeperDive` keeps its promise: Composes the push-off, sagittal turning flight and side slide arrival on the ground; the compiler solves the dive launch, airborne turn and contact stop. The SDK test coverage in `packages/motions/src/executable/cases/feature/sportFeatures.ts` (sport-keeper-dive-*) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
