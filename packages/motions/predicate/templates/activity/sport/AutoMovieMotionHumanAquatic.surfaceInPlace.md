# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.surfaceInPlace

## @evidence .agents/skills/contracts/templates.md#primitive-composition

An in-place bout binds the selected stroke with the authored water level and cycle count.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanAquatic.surfaceInPlace` forwards `{ kind: props.kind, water: props.water, count: props.cycles }` to `swim` without waypoints or local duration math; stroke cycle timing and surface immersion are computed by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Test suite `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanAquatic.test.ts` exercises `AutoMovieMotionHumanAquatic.surfaceInPlace` in "each surface technique leaves the swimmer immersed".
