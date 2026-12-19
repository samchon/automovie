# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.thighTrap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the single-support gather, thigh lift, reception and return with a segment deflect on the ball; the compiler solves the stance and ball response.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playThighTrap, which writes literal phase durations and support key postures from the authored beat seconds and postures, plus the segment share target and zero-restitution deflect, without solving the thigh.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.thighTrap: Composes the single-support gather, thigh lift, reception and return with a segment deflect on the ball; the compiler solves the stance and ball response. The public SDK test `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSportTemplates.test.ts` ("sport thighTrap prepares the raised thigh reception and settle") exercises `AutoMovieMotionHumanSport.thighTrap` directly and asserts that sport thighTrap prepares the raised thigh reception and settle.
