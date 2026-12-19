# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.rimHand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares a live hand goal targeting the front rim arc at the given radius and side share for one or two hands; the compiler places the palm on the moving rim.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds the literal ring target with the authored radius and one of the fixed shares 0.25, 0.375 or 0.125 from the hand count and side, without reading hoop geometry.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCourt.rimHand` keeps its promise: Declares a live hand goal targeting the front rim arc at the given radius and side share for one or two hands; the compiler places the palm on the moving rim. The namespace SDK cases in `packages/motions/src/executable/cases/feature/catchFeatures.ts` (catchFeatures) and `packages/motions/src/executable/cases/feature/courtFeatures.ts` (courtFeatures) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
