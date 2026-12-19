# src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.spanCranequin

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes approach, wind and spanned phases with crank turn grip, optional stabilising fore-end grip and crossbow custody; the compiler solves the winding and arm support.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal 0.5 and 0.4 phases, default angle 360 and the paced winding length of one turn in 0.7 s with at least 0.4 s, plus hold/carry/grip operand descriptors, without resolving the crank.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCrossbow.spanCranequin: Composes approach, wind and spanned phases with crank turn grip, optional stabilising fore-end grip and crossbow custody; the compiler solves the winding and arm support. The public SDK test `packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.test.ts` ("crossbow spanCranequin prepares the crank winding to spanned") exercises `AutoMovieMotionHumanCrossbow.spanCranequin` directly and asserts that crossbow spanCranequin prepares the crank winding to spanned.
