# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.shoulderClasp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `one` and `other`, each performing `touch` with a right palm hold on the opposite role's left shoulder; the record maps role subjects and params for a mutual chain cast.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/shoulderClasp.ts#shoulderClasp`, which only constructs the literal role action record and its parameter callback; no measurement or pose is computed in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanSocial.shoulderClasp: Motion template. It returns a mutual record casting `one` and `other`, each performing `touch` with a right palm hold on the opposite role's left shoulder; the record maps role subjects and params for a mutual chain cast. The feature case `social-shoulderClasp` in `packages/motions/src/executable/cases/feature/socialFeatures.ts` casts `a` and `b`, 0.45 m apart face to face, through the record with `AutoMovieMotionHumanChain.together` and `AutoMovieMotionHumanTouch.touch` for both roles. It requires `a`'s `ready` to come no later than `a`'s `relax`, and `a`'s right palm to meet `b`'s left shoulder within the shared site tolerance from `ready` to `relax`. It does not read `b`'s palm.
