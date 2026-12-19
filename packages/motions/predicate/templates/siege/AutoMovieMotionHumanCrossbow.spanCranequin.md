# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanCranequin

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes approach, wind and spanned phases with crank turn grip, optional stabilising fore-end grip and crossbow custody; the compiler solves the winding and arm support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal 0.5 and 0.4 phases, default angle 360 and the paced winding length of one turn in 0.7 s with at least 0.4 s, plus hold/carry/grip operand descriptors, without resolving the crank.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCrossbow.spanCranequin: Composes approach, wind and spanned phases with crank turn grip, optional stabilising fore-end grip and crossbow custody; the compiler solves the winding and arm support. It promises a crank turned in the hand until the string is drawn. The feature case `crossbow-span-cranequin` in `packages/motions/src/executable/cases/feature/crossbowFeatures.ts` winds one turn on the stock bow lying at the right hand's reach, and requires `wind` before `spanned`, the right hand in contact with the crossbow from `wind` to `spanned`, and the string's `nock` moving by more than the refinement tolerance from the film start to `spanned`.
