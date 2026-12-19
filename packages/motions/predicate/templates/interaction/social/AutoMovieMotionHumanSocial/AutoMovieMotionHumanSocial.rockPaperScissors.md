# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.rockPaperScissors

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record with roles `one` and `other`, each performing `shakeFist` for three pumps; the record declares the shared action name and count for the pair.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialRockPaperScissors.ts#humanSocialRockPaperScissors`, which returns a literal record and count; it calculates no pump timing or pose, and the Motion compiler executes the registered action.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.rockPaperScissors: Motion template. It returns a mutual record with roles `one` and `other`, each performing `shakeFist` for three pumps; the record declares the shared action name and count for the pair. No public test or feature case plays this record's cast. It names a `shakeFist` action that no SDK template implements, so the promise of three fist pumps from one start is unmeasured (#5411). The SDK test that compared the record's returned parameters with the declared ones was removed.
