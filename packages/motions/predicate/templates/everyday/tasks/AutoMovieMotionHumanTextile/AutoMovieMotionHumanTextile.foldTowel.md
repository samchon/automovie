# src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.foldTowel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Composes the towel grasp, lift and fold strokes through src/internal/textile-actions/handleTextile.ts#handleTextile with the authored course, landmark events lifted and folded, and decisive folded for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTextile.foldTowel calls handleTextile with the authored stroke declarations, which builds the two-hand grasp, contact, stroke and release operations; the Motion compiler solves the arms and handle contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanTextile.foldTowel` lifts a towel's free edge by its two authored material particles and folds it onto its opposite corners through lift and fold strokes before releasing after `folded`; its test `folds a towel with two native material grips through lift and lay` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.test.ts` specifies grasped/lifted/folded/released cues, both hand material grips across the fold and changed tracks when the destination moves, while recording the compiler diagnostic `target: a material particle has no named grip site`.
