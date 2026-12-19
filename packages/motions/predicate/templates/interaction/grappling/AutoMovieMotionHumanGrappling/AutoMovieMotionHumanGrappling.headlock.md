# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.headlock

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes the clinch template with its grip fixed to `headlock`, placing one arm around the partner's neck and the other palm on the head from behind; the clinch helper builds the arm reach, grip closures and optional balance declarations.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It spreads only the literal `grip: "headlock"` into the context params and calls `src/internal/clinch/playClinch.ts#playClinch`; the Motion compiler solves the arm and head contacts from that declaration.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGrappling.headlock: Motion template. It composes the clinch template with its grip fixed to `headlock`, placing one arm around the partner's neck and the other palm on the head from behind; the clinch helper builds the arm reach, grip closures and optional balance declarations. The concrete case `grapplehold-headlock` in `packages/motions/src/executable/cases/stageFightCases.ts` exercises `AutoMovieMotionHumanGrappling.headlock` through the public motion composition.
