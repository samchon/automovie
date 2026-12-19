# src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.slideOnSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a two-handed prop slide over its work surface by declaring a world mark and a proportional X/Z frame target on the prop root, then binding them to the rigid two-hand carry template.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/carrying/prepareHumanTabletopMove.ts#prepareHumanTabletopMove`, passing the literal `proportional` target from the local `at` frame helper. That helper builds the phase and `custodyShare` declarations on the precompiled `RIGID_CARRY` declaration; the Motion compiler moves the prop and hands.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCarrying.slideOnSurface` keeps its promise: Motion template. It composes a two-handed prop slide over its work surface by declaring a world mark and a proportional X/Z frame target on the prop root, then binding them to the rigid two-hand carry template. The namespace SDK cases in `packages/motions/src/executable/cases/feature/carryingFeatures.ts` (carry-box, carry-tray, carry-lift-two-hand) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
