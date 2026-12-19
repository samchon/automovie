# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.presentRifle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes aim and presented phases with both hands shouldering the rifle and laying its bore on target; the compiler solves the shoulder fit and support grip.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal aim 0.6 and default hold one phases and delegates to wield with a lay goal using the cited RIFLE_DRILL_POSES aim pose, without computing the butt pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanRifle.presentRifle: Composes aim and presented phases with both hands shouldering the rifle and laying its bore on target; the compiler solves the shoulder fit and support grip. The concrete case `rifle-present` in `packages/motions/src/executable/cases/feature/rifleFeatures.ts` exercises `AutoMovieMotionHumanRifle.presentRifle` through the public motion composition.
