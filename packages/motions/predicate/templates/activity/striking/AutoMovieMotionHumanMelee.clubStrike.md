# src/templates/activity/striking/AutoMovieMotionHumanMelee.ts#AutoMovieMotionHumanMelee.clubStrike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Compose an overhead club strike through Fencing.cut with strike tip and edge.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanMelee.clubStrike` delegates directly to `Fencing.cut` with `from: 'above'`, `edge: 'strike'`, `tip: 'strike'` and `through: { x: 0, y: -1, z: 0 }`; overhead club trajectory and impact pose are solved by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature case `weapon-club-strike` in `packages/motions/src/executable/cases/feature/weaponFeatures.ts` brings a baton taken in the right hand down at a point 1 m ahead at chest height and requires the baton's striking site on that point at `stroke` with the hand still gripping it.
