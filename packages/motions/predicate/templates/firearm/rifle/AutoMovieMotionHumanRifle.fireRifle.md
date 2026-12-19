# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.fireRifle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes either the firing press, the failure press or a seeded chance branch choosing between them with the trigger press and recoil posed; the compiler solves the rifle motion and evaluates the chance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal discharge, alternative failure action and rate branch from the authored outcome and default misfire rate 0.05 with the cited source, without sampling the chance here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanRifle.fireRifle` keeps its promise: Composes either the firing press, the failure press or a seeded chance branch choosing between them with the trigger press and recoil posed; the compiler solves the rifle motion and evaluates the chance. The SDK test coverage in `packages/motions/src/executable/cases/feature/rifleFeatures.ts` (rifle-fire) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
