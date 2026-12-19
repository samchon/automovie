# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.misfireRifle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the failed trigger press with a barrel dip and no recoil through the layered action; the compiler solves the rifle and arms.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to fail, which writes literal press 0.12 and misfire 0.36 plus hold durations with misfire and aim lay stages, without computing rifle motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanRifle.misfireRifle: Composes the failed trigger press with a barrel dip and no recoil through the layered action; the compiler solves the rifle and arms. It promises a failed press on the shouldered rifle with the rifle kept in both hands. The feature case `rifle-misfire` in `packages/motions/src/executable/cases/feature/rifleFeatures.ts` picks a percussion rifle up by its `grip` in the right hand, presents it and misfires, and requires the presentation's `presented` before `misfire` and the left hand gripping the rifle at `misfire`; it does not measure the barrel's dip or the absence of recoil.
