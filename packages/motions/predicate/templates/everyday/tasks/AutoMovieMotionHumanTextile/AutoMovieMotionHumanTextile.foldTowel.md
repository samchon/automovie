# src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.foldTowel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Composes the towel grasp, lift and fold strokes through src/internal/textile-actions/handleTextile.ts#handleTextile with the authored course, landmark events lifted and folded, and decisive folded for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTextile.foldTowel calls handleTextile with the authored stroke declarations, which builds the two-hand grasp, contact, stroke and release operations; the Motion compiler solves the arms and handle contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `folds a towel with two native material grips through lift and lay` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.test.ts` stages a towel with two named particles and drives `AutoMovieMotionHumanTextile.foldTowel` through lift and fold strokes, expecting grasped/lifted/folded/released cues, both hand material grips spanning the fold and a moved destination changing tracks; the compiler currently stops at `target: a material particle has no named grip site`.
