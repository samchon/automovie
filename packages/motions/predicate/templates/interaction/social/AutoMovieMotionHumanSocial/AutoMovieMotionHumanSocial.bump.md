# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.bump

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record for two roles performing `fistBump` with an optional shared meeting window; the record names roles `one` and `other` and forwards the partner and window data.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialBump.ts#humanSocialBump`, which builds literal action records and role-to-subject mapping; it computes no time or position, leaving the Motion compiler to solve the fist bump.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.bump: Motion template. It returns a mutual record for two roles performing `fistBump` with an optional shared meeting window; the record names roles `one` and `other` and forwards the partner and window data. The feature case `social-bump-window` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` casts `a` and `b`, 0.6 m apart face to face, through the record with a window from second 1.5 to second 3, and plays each role's `fistBump` with `AutoMovieMotionHumanChain.together`. It requires `a`'s `meet` to come no later than `a`'s `rebound`, `a`'s and `b`'s `meet` to fall on the same second, both right `fist` sockets to meet within the shared site tolerance at `meet`, `meet` no earlier than second 1.5, and `a`'s `rebound` no later than second 3.
