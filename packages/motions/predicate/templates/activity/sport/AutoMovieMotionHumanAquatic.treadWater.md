# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.treadWater

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The surface bout uses the upright treading stroke.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanAquatic.treadWater` delegates directly to `surfaceInPlace({ ...props, kind: "treadWater" })`, passing only the upright treading stroke name, water height and cycle count while the compiler computes treading kicks and sculling motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Test suite `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanAquatic.test.ts` exercises `AutoMovieMotionHumanAquatic.treadWater` in "each surface technique leaves the swimmer immersed".
