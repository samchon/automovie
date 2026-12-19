# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.slidingTackle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the forward leave, transverse hip-first turning flight and hip friction slide to a stop; the compiler solves the launch, turn and ground contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playGroundDefense, which writes literal transverse hipFirst turns with twist from side and lean, and a hip slide arrival using feet and friction, without computing the tackle.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.slidingTackle: Composes the forward leave, transverse hip-first turning flight and hip friction slide to a stop; the compiler solves the launch, turn and ground contact. The concrete case `sport-sliding-tackle` in `packages/motions/src/executable/cases/feature/sportFeatures.ts` exercises `AutoMovieMotionHumanSport.slidingTackle` through the public motion composition.
