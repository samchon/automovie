# src/templates/activity/sport/AutoMovieMotionHumanSwimming.ts#AutoMovieMotionHumanSwimming.immersed

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The immersed operation carries the body for one fixed phase in the specified water.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The water, optional input speed and optional stroke belong to the same operation. The compiler resolves buoyancy and drag.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Test suite `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanAquatic.test.ts` exercises `AutoMovieMotionHumanSwimming.immersed` in "passive immersion and one breaststroke keep their fixed duration".
