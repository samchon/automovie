# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.presentRifle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes aim and presented phases with both hands shouldering the rifle and laying its bore on target; the compiler solves the shoulder fit and support grip.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal aim 0.6 and default hold one phases and delegates to wield with a lay goal using the cited RIFLE_DRILL_POSES aim pose, without computing the butt pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanRifle.presentRifle: Composes aim and presented phases with both hands shouldering the rifle and laying its bore on target; the compiler solves the shoulder fit and support grip. It promises the rifle shouldered with the support hand under its fore-end. The feature case `rifle-present` in `packages/motions/src/executable/cases/feature/rifleFeatures.ts` picks a percussion rifle up by its `grip` in the right hand and presents it, and requires at `presented` the left hand gripping the rifle and its `gripLeft` socket meeting the rifle's `foreEnd` site within the site tolerance.
