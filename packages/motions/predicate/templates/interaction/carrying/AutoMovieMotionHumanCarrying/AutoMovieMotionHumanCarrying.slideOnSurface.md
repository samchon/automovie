# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.slideOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a two-handed prop slide over its work surface by declaring a world mark and a proportional X/Z frame target on the prop root, then binding them to the rigid two-hand carry template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanTabletopMove.ts#prepareHumanTabletopMove`, passing the literal `proportional` target from the local `at` frame helper. That helper builds the phase and `custodyShare` declarations on the precompiled `RIGID_CARRY` declaration; the Motion compiler moves the prop and hands.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrying.slideOnSurface: Motion template. It composes a two-handed prop slide over its work surface by declaring a world mark and a proportional X/Z frame target on the prop root, then binding them to the rigid two-hand carry template. The public SDK test `packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.remaining.test.ts` ("carrying slideOnSurface refuses an unstaged held prop") exercises `AutoMovieMotionHumanCarrying.slideOnSurface` directly and asserts that carrying slideOnSurface refuses an unstaged held prop.
