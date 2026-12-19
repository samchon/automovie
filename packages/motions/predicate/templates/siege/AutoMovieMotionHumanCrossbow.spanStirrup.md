# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanStirrup

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes approach, draw and spanned phases with a foot planted in the stirrup, optional trunk lean and a grip slide on the string; the compiler solves the spanning motion.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal 0.5 approach and spanned phases, default draw 0.9 and lean 18, plus the cited string travel 5.5 inches in metres and primitive operand declarations, without solving the draw.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCrossbow.spanStirrup: Composes approach, draw and spanned phases with a foot planted in the stirrup, optional trunk lean and a grip slide on the string; the compiler solves the spanning motion. It promises a foot held in the stirrup while the hand draws the string back. The feature case `crossbow-span-stirrup` in `packages/motions/src/executable/cases/feature/crossbowFeatures.ts` stands the stock bow upright on its stirrup before the left foot, and requires `draw` before `spanned`, the left foot in contact with the crossbow from `draw` to `spanned`, the right hand in contact with it at `spanned`, and the string's `nock` moving by more than the refinement tolerance from the film start to `spanned`.
