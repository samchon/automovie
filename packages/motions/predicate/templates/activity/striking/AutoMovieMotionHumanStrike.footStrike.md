# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.footStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a heel, sole or jumping foot strike with optional pivot, hop flight, guard hold and support recovery; the compiler solves the leg path, flight and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playFootStrike, which writes literal spin-turn table values, a leg-length launch apex, range phases and sole or heel point selection from technique and flags, without solving the kick.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.footStrike: Composes a heel, sole or jumping foot strike with optional pivot, hop flight, guard hold and support recovery; the compiler solves the leg path, flight and contact. The feature case `strike-row-footStrike` in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` throws a lead side kick (`technique: "side"`, `leg: "lead"`) at the abdomen of a partner 1 m ahead and requires `launch`, `impact` and `recovered` in that order, the left heel on the abdomen at `impact`, and the left foot off the floor there.
