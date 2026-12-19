# src/templates/activity/sport/AutoMovieMotionHumanDarts.ts#AutoMovieMotionHumanDarts.throwDart

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the authored prepare, deliver, release, follow and recover throw with arm joint keys, dart launch toward the board and opening hand; the compiler solves the arm path, release and dart flight.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal phase durations from the authored seconds, joint key declarations from the three supplied angle sets and a target launch from board and flight values plus flat hand shape, without computing the throw.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanDarts.throwDart: Composes the authored prepare, deliver, release, follow and recover throw with arm joint keys, dart launch toward the board and opening hand; the compiler solves the arm path, release and dart flight. It promises a dart held up to the release that then leaves the hand toward the board. The feature case `darts-throw-right` in `packages/motions/src/executable/cases/feature/dartFeatures.ts` throws a dart picked up by the right hand at a bull 1.73 m up and 2.37 m ahead and requires `ready`, `release` and `relax` in that order, the right hand gripping the dart at `ready` and off it at `relax`, and the dart's tip travelling along the floor by more than the refinement tolerance from `release` to `relax`; it does not check that the tip moves toward the bull, so the direction of the flight is not verified.
