# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.thighTrap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the single-support gather, thigh lift, reception and return with a segment deflect on the ball; the compiler solves the stance and ball response.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playThighTrap, which writes literal phase durations and support key postures from the authored beat seconds and postures, plus the segment share target and zero-restitution deflect, without solving the thigh.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.thighTrap: Composes the single-support gather, thigh lift, reception and return with a segment deflect on the ball; the compiler solves the stance and ball response. It promises a ball received on the raised thigh while the body stands on the other foot, then a return to standing. The feature case `sport-thigh-trap` in `packages/motions/src/executable/cases/feature/sportFeatures.ts` drops a chest-trapped football onto the raised right thigh and requires the chest trap's `trap` before the thigh trap's `trap`, the right foot off the floor at the thigh trap's `trap`, the left sole within the slip tolerance of where it stood from the film start to the film end, and a standing end.
