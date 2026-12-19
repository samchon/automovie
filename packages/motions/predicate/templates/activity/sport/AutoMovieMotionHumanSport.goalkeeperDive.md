# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.goalkeeperDive

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the push-off, sagittal turning flight and side slide arrival on the ground; the compiler solves the dive launch, airborne turn and contact stop.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playGroundDefense, which writes a literal quarter somersault sign from the authored side and a slide arrival request using side, feet and friction, without computing the dive.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.goalkeeperDive: Composes the push-off, sagittal turning flight and side slide arrival on the ground; the compiler solves the dive launch, airborne turn and contact stop. The concrete case `sport-keeper-dive-left` in `packages/motions/src/executable/cases/feature/sportFeatures.ts` exercises `AutoMovieMotionHumanSport.goalkeeperDive` through the public motion composition.
