# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanCranequin

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes approach, wind and spanned phases with crank turn grip, optional stabilising fore-end grip and crossbow custody; the compiler solves the winding and arm support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal 0.5 and 0.4 phases, default angle 360 and the paced winding length of one turn in 0.7 s with at least 0.4 s, plus hold/carry/grip operand descriptors, without resolving the crank.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCrossbow.spanCranequin` keeps its promise: Composes approach, wind and spanned phases with crank turn grip, optional stabilising fore-end grip and crossbow custody; the compiler solves the winding and arm support. The namespace SDK cases in `packages/motions/src/executable/cases/feature/crossbowFeatures.ts` (crossbow-aim, crossbow-shoot) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.
