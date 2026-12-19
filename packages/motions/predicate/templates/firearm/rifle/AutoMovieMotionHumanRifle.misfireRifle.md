# src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.misfireRifle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the failed trigger press with a barrel dip and no recoil through the layered action; the compiler solves the rifle and arms.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to fail, which writes literal press 0.12 and misfire 0.36 plus hold durations with misfire and aim lay stages, without computing rifle motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanRifle.misfireRifle: Composes the failed trigger press with a barrel dip and no recoil through the layered action; the compiler solves the rifle and arms. The public SDK test `packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.test.ts` ("rifle misfireRifle prepares the failed press without recoil") exercises `AutoMovieMotionHumanRifle.misfireRifle` directly and asserts that rifle misfireRifle prepares the failed press without recoil.
