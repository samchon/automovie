# src/templates/interaction/social/AutoMovieMotionHumanSocial.ts#AutoMovieMotionHumanSocial.shoulderClasp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It returns a mutual record casting `one` and `other`, each performing `touch` with a right palm hold on the opposite role's left shoulder; the record maps role subjects and params for a mutual chain cast.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/coupled-choreography/shoulderClasp.ts#shoulderClasp`, which only constructs the literal role action record and its parameter callback; no measurement or pose is computed in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSocial.shoulderClasp` keeps its promise: Motion template. It returns a mutual record casting `one` and `other`, each performing `touch` with a right palm hold on the opposite role's left shoulder; the record maps role subjects and params for a mutual chain cast. The SDK test coverage in `packages/motions/src/executable/cases/feature/socialFeatures.ts` (social-*) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
