# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.slidingTackle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the forward leave, transverse hip-first turning flight and hip friction slide to a stop; the compiler solves the launch, turn and ground contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playGroundDefense, which writes literal transverse hipFirst turns with twist from side and lean, and a hip slide arrival using feet and friction, without computing the tackle.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSport.slidingTackle` keeps its promise: Composes the forward leave, transverse hip-first turning flight and hip friction slide to a stop; the compiler solves the launch, turn and ground contact. The SDK test coverage in `packages/motions/src/executable/cases/feature/sportFeatures.ts` (sport-sliding-tackle) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
