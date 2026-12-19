# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.fireRifle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes either the firing press, the failure press or a seeded chance branch choosing between them with the trigger press and recoil posed; the compiler solves the rifle motion and evaluates the chance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal discharge, alternative failure action and rate branch from the authored outcome and default misfire rate 0.05 with the cited source, without sampling the chance here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanRifle.fireRifle: Composes either the firing press, the failure press or a seeded chance branch choosing between them with the trigger press and recoil posed; the compiler solves the rifle motion and evaluates the chance. It promises a shot from the shouldered rifle with the support hand still on it after the recoil. The feature case `rifle-fire` in `packages/motions/src/executable/cases/feature/rifleFeatures.ts` picks a percussion rifle up by its `grip` in the right hand, presents it and fires, and requires the presentation's `presented` before the shot's `break` and the left hand gripping the rifle at `risen`.
