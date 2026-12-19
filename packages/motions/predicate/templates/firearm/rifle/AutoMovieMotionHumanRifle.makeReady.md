# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.makeReady

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes raise and ready phases with both hands wielding the rifle across the chest at the ready drill pose; the compiler solves the arms, trunk blade and support grip.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal raise 0.65 and default hold 0.5 phases and delegates to wield with a lay goal using the cited RIFLE_DRILL_POSES ready pose and sight line, without fitting the rifle.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanRifle.makeReady` keeps its promise: Composes raise and ready phases with both hands wielding the rifle across the chest at the ready drill pose; the compiler solves the arms, trunk blade and support grip. The SDK test coverage in `packages/motions/src/executable/cases/feature/rifleFeatures.ts` (rifle-make-ready) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
