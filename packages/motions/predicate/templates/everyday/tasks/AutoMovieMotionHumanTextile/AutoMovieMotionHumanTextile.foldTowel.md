# src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.foldTowel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Composes the towel grasp, lift and fold strokes through src/internal/textile-actions/handleTextile.ts#handleTextile with the authored course, landmark events lifted and folded, and decisive folded for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTextile.foldTowel calls handleTextile with the authored stroke declarations, which builds the two-hand grasp, contact, stroke and release operations; the Motion compiler solves the arms and handle contacts.
