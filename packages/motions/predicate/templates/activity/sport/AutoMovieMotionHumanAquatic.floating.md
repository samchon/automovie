# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.floating

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The surface bout uses the supine floating stroke.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanAquatic.floating` delegates directly to `surfaceInPlace({ ...props, kind: "float" })`, binding only the supine float stroke name, water plane and cycle count while the compiler computes buoyancy and pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Test suite `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanAquatic.test.ts` exercises `AutoMovieMotionHumanAquatic.floating` in "each surface technique leaves the swimmer immersed".
