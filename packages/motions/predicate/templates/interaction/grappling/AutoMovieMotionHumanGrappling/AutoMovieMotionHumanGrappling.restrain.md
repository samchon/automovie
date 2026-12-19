# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.restrain

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes the clinch template with a three-second authored hold for restraining a partner; the clinch helper declares the paired grasps, partner contacts and hold phase.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It forwards `hold: 3` in the params to `src/internal/clinch/playClinch.ts#playClinch` and performs no calculation; the Motion compiler solves the restraint motion and timing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGrappling.restrain: Motion template. It composes the clinch template with a three-second authored hold for restraining a partner; the clinch helper declares the paired grasps, partner contacts and hold phase. The feature case `grappling-restrain` in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` stands `a` 0.45 m before `b`, face to face, and plays `restrain` with grip `collarSleeve` on partner `b`, who stands. It requires `ready` to come no later than `relax`, and `ready` to `relax` to last 3 seconds within the case's clock rounding. It does not read where the hands close.
