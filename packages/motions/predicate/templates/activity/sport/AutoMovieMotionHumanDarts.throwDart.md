# src/templates/activity/sport/AutoMovieMotionHumanDarts.ts#AutoMovieMotionHumanDarts.throwDart

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the authored prepare, deliver, release, follow and recover throw with arm joint keys, dart launch toward the board and opening hand; the compiler solves the arm path, release and dart flight.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal phase durations from the authored seconds, joint key declarations from the three supplied angle sets and a target launch from board and flight values plus flat hand shape, without computing the throw.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanDarts.throwDart: Composes the authored prepare, deliver, release, follow and recover throw with arm joint keys, dart launch toward the board and opening hand; the compiler solves the arm path, release and dart flight. The concrete case `darts-throw-right` in `packages/motions/src/executable/cases/feature/dartFeatures.ts` exercises `AutoMovieMotionHumanDarts.throwDart` through the public motion composition.
