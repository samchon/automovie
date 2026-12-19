# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.rockPaperScissors

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record with roles `one` and `other`, each performing `shakeFist` for three pumps; the record declares the shared action name and count for the pair.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/humanSocialRockPaperScissors.ts#humanSocialRockPaperScissors`, which returns a literal record and count; it calculates no pump timing or pose, and the Motion compiler executes the registered action.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.rockPaperScissors: Motion template. It returns a mutual record with roles `one` and `other`, each performing `shakeFist` for three pumps; the record declares the shared action name and count for the pair. The public SDK test `packages/motions/src/templates/interaction/social/AutoMovieMotionHumanSocial.test.ts` ("social rockPaperScissors casts both roles of three fist pumps") exercises `AutoMovieMotionHumanSocial.rockPaperScissors` directly and asserts that social rockPaperScissors casts both roles of three fist pumps.
