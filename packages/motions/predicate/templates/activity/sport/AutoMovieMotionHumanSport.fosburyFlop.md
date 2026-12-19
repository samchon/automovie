# src/templates/activity/sport/AutoMovieMotionHumanSport.ts#AutoMovieMotionHumanSport.fosburyFlop

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the high-jump takeoff, twisted arching flight over the bar, cushion landing on the mat and bar clearance over flight; the compiler solves the launch, flight and landing contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playLaunchedFall, which writes literal twist and somersault signs from the authored twist choice and arrival land and clearance declarations from mat, bar, frequency and travel, without computing the jump.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSport.fosburyFlop: Composes the high-jump takeoff, twisted arching flight over the bar, cushion landing on the mat and bar clearance over flight; the compiler solves the launch, flight and landing contacts. It promises a take-off from the run-up into a flight that lands on the mat and sinks it. The feature case `sport-high-jump` in `packages/motions/src/executable/cases/feature/sportFieldFeatures.ts` cuts a curved run at its second right heel strike into a flop off the right foot at 3.8 m/s across and 4.6 m/s up over a 1.4 m bar and requires `flight` before `touchdown`, the hips moving along the floor by more than the site tolerance between them, and the mat's surface pressed by more than the site tolerance from `flight` to the film end.
