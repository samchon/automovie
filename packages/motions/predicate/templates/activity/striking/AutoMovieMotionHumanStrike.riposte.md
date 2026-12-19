# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.riposte

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a thrust out of a parry with blade strike and support grip phases; the compiler solves the returning point path and target contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards the authored context unchanged to playBladeAttack, constructing no riposte trajectory.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStrike.riposte: Composes a thrust out of a parry with blade strike and support grip phases; the compiler solves the returning point path and target contact. The public SDK test `packages/motions/src/templates/activity/striking/AutoMovieMotionHumanStrike.blade.test.ts` ("strike blade row %s prepares its authored stroke", row `riposte`) exercises `AutoMovieMotionHumanStrike.riposte` directly and asserts that strike blade row riposte prepares its authored stroke.
