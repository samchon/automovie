# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.misfireRifle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the failed trigger press with a barrel dip and no recoil through the layered action; the compiler solves the rifle and arms.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to fail, which writes literal press 0.12 and misfire 0.36 plus hold durations with misfire and aim lay stages, without computing rifle motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanRifle.misfireRifle` keeps its promise: Composes the failed trigger press with a barrel dip and no recoil through the layered action; the compiler solves the rifle and arms. The namespace SDK cases in `packages/motions/src/executable/cases/feature/rifleFeatures.ts` (rifle-make-ready, rifle-present, rifle-fire) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
