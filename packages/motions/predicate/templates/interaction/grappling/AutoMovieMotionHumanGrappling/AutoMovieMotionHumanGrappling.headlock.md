# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.headlock

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes the clinch template with its grip fixed to `headlock`, placing one arm around the partner's neck and the other palm on the head from behind; the clinch helper builds the arm reach, grip closures and optional balance declarations.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It spreads only the literal `grip: "headlock"` into the context params and calls `src/internal/clinch/playClinch.ts#playClinch`; the Motion compiler solves the arm and head contacts from that declaration.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanGrappling.headlock` keeps its promise: Motion template. It composes the clinch template with its grip fixed to `headlock`, placing one arm around the partner's neck and the other palm on the head from behind; the clinch helper builds the arm reach, grip closures and optional balance declarations. The namespace SDK cases in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` (grappling-headlock-from-behind, grappling-restrain, grappling-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
