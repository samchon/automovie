# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.restrain

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes the clinch template with a three-second authored hold for restraining a partner; the clinch helper declares the paired grasps, partner contacts and hold phase.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It forwards `hold: 3` in the params to `src/internal/clinch/playClinch.ts#playClinch` and performs no calculation; the Motion compiler solves the restraint motion and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGrappling.restrain: Motion template. It composes the clinch template with a three-second authored hold for restraining a partner; the clinch helper declares the paired grasps, partner contacts and hold phase. The concrete case `grappling-restrain` in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` exercises `AutoMovieMotionHumanGrappling.restrain` through the public motion composition.
