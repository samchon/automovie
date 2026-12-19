# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.stageBladeFootwork

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the staged step shuffle and forward spine pose over five share phases on the authored action clock; the compiler solves the footwork and trunk follow.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playBladeFootwork, which selects cited step shares, travel, follow and duration data, builds literal scaled phase parts and shuffle targets without computing steps.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.stageBladeFootwork: Composes the staged step shuffle and forward spine pose over five share phases on the authored action clock; the compiler solves the footwork and trunk follow. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.blade.test.ts` ("strike stageBladeFootwork prepares the authored stage step") exercises `AutoMovieMotionHumanStrike.stageBladeFootwork` directly and asserts that strike stageBladeFootwork prepares the authored stage step.
