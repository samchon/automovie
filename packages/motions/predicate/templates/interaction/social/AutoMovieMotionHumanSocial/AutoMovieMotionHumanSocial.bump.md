# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.bump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record for two roles performing `fistBump` with an optional shared meeting window; the record names roles `one` and `other` and forwards the partner and window data.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialBump.ts#humanSocialBump`, which builds literal action records and role-to-subject mapping; it computes no time or position, leaving the Motion compiler to solve the fist bump.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.bump: Motion template. It returns a mutual record for two roles performing `fistBump` with an optional shared meeting window; the record names roles `one` and `other` and forwards the partner and window data. The public SDK test `packages/motions/src/templates/interaction/social/AutoMovieMotionHumanSocial.test.ts` ("social bump casts both fist bump roles with the authored window") exercises `AutoMovieMotionHumanSocial.bump` directly and asserts that social bump casts both fist bump roles with the authored window.
