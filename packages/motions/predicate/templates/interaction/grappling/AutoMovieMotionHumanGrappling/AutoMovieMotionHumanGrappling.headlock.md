# src/templates/interaction/grappling/AutoMovieMotionHumanGrappling.ts#AutoMovieMotionHumanGrappling.headlock

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes the clinch template with its grip fixed to `headlock`, placing one arm around the partner's neck and the other palm on the head from behind; the clinch helper builds the arm reach, grip closures and optional balance declarations.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It spreads only the literal `grip: "headlock"` into the context params and calls `src/internal/clinch/playClinch.ts#playClinch`; the Motion compiler solves the arm and head contacts from that declaration.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGrappling.headlock: Motion template. It composes the clinch template with its grip fixed to `headlock`, placing one arm around the partner's neck and the other palm on the head from behind; the clinch helper builds the arm reach, grip closures and optional balance declarations. The feature case `grappling-headlock-from-behind` in `packages/motions/src/executable/cases/feature/grapplingFeatures.ts` stands `a` 0.45 m behind `b`, both facing the same way, and plays a 0.3-second `stand` then `headlock` on partner `b` with the right hand, while `b` stands. It requires `ready` to come no later than `relax`, `ready` to `relax` to last the 2-second default hold within the case's clock rounding, `a`'s right palm to meet the left side of `b`'s neck and `a`'s left palm to meet the back of `b`'s head, each within the region tolerance at `ready`.
