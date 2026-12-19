# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.lunge

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a thrust with a leading-foot lunge and recovery through the blade attack declaration; the compiler solves the arm, step and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Adds the literal advance lunge override to the authored params and delegates to playBladeAttack, computing no lunge travel.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.lunge: Composes a thrust with a leading-foot lunge and recovery through the blade attack declaration; the compiler solves the arm, step and contact. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.blade.test.ts` ("strike blade row %s prepares its authored stroke", row `lunge`) exercises `AutoMovieMotionHumanStrike.lunge` directly and asserts that strike blade row lunge prepares its authored stroke.
