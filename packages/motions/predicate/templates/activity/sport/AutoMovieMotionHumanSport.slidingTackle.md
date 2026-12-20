# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.slidingTackle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The backward hip-first pitch carries a body-axis twist toward the selected hip. The slide takes the flight tangent at touchdown and must reach its friction stop within the authored settle time.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSport.slidingTackle binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.slidingTackle: Composes the forward leave, transverse hip-first turning flight and hip friction slide to a stop; the compiler solves the launch, turn and ground contact. It promises a hip-first leave that lands low and slides on. The feature case `sport-sliding-tackle` in `packages/motions/src/executable/cases/feature/sportFeatures.ts` pushes off both feet at 2.5 m/s forward and 1 m/s up and requires `flight` before `touchdown`, the hips at least 0.3 m lower at `touchdown` than at the film start, and the hips moving along the floor by more than the site tolerance from `touchdown` to the film end.
