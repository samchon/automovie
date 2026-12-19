# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanStirrup

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes approach, draw and spanned phases with a foot planted in the stirrup, optional trunk lean and a grip slide on the string; the compiler solves the spanning motion.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal 0.5 approach and spanned phases, default draw 0.9 and lean 18, plus the cited string travel 5.5 inches in metres and primitive operand declarations, without solving the draw.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCrossbow.spanStirrup` keeps its promise: Composes approach, draw and spanned phases with a foot planted in the stirrup, optional trunk lean and a grip slide on the string; the compiler solves the spanning motion. The namespace SDK cases in `packages/motions/src/executable/cases/feature/crossbowFeatures.ts` (crossbow-aim, crossbow-shoot) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
