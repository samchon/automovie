# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.slidingTackle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the forward leave, transverse hip-first turning flight and hip friction slide to a stop; the compiler solves the launch, turn and ground contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playGroundDefense, which writes literal transverse hipFirst turns with twist from side and lean, and a hip slide arrival using feet and friction, without computing the tackle.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.slidingTackle: Composes the forward leave, transverse hip-first turning flight and hip friction slide to a stop; the compiler solves the launch, turn and ground contact. It promises a hip-first leave that lands low and slides on. The feature case `sport-sliding-tackle` in `packages/motions/src/executable/cases/feature/sportFeatures.ts` pushes off both feet at 2.5 m/s forward and 1 m/s up and requires `flight` before `touchdown`, the hips at least 0.3 m lower at `touchdown` than at the film start, and the hips moving along the floor by more than the site tolerance from `touchdown` to the film end.
