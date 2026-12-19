# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.footStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a heel, sole or jumping foot strike with optional pivot, hop flight, guard hold and support recovery; the compiler solves the leg path, flight and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playFootStrike, which writes literal spin-turn table values, a leg-length launch apex, range phases and sole or heel point selection from technique and flags, without solving the kick.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.footStrike: Composes a heel, sole or jumping foot strike with optional pivot, hop flight, guard hold and support recovery; the compiler solves the leg path, flight and contact. The public SDK test `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanEvaluator.preparedPlayback.test.ts` ("a prepared foot strike leaves its occurrence unread during playback") exercises `AutoMovieMotionHumanStrike.footStrike` directly and asserts that a prepared foot strike leaves its occurrence unread during playback.
