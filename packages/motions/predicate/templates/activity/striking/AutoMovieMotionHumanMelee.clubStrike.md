# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.clubStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes an overhead club strike through Fencing.cut with strike tip and edge; the compiler solves the downward swing and contact.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Merges literal edge strike, from above and tip strike overrides onto the authored params and calls Fencing.cut, deriving no overhead path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMelee.clubStrike: Composes an overhead club strike through Fencing.cut with strike tip and edge; the compiler solves the downward swing and contact. The concrete case `weapon-club-strike` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` exercises `AutoMovieMotionHumanMelee.clubStrike` through the public motion composition.
