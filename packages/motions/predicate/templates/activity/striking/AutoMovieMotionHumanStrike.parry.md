# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.parry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes meeting an incoming blade with the forte or closing a line, with optional carried blade follow and support grip; the compiler solves the parry and blade contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playBladeParry, which writes literal forte and foible shares, meeting between-blade or drill targets and facing vectors from the opening, without solving blade motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.parry: Composes meeting an incoming blade with the forte or closing a line, with optional carried blade follow and support grip; the compiler solves the parry and blade contacts. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.blade.test.ts` ("strike blade row %s closes its drill line and keeps the meeting", row `parry`) exercises `AutoMovieMotionHumanStrike.parry` directly and asserts that strike blade row parry closes its drill line and keeps the meeting.
