# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.bind

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a parry held on the attacker's blade for one second with arm and support grip declarations; the compiler solves the sustained blade contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Adds literal hold one to the authored parry params and forwards to playBladeParry, deriving no blade displacement.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.bind: Composes a parry held on the attacker's blade for one second with arm and support grip declarations; the compiler solves the sustained blade contact. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.blade.test.ts` ("strike blade row %s closes its drill line and keeps the meeting", row `bind`) exercises `AutoMovieMotionHumanStrike.bind` directly and asserts that strike blade row bind closes its drill line and keeps the meeting.
