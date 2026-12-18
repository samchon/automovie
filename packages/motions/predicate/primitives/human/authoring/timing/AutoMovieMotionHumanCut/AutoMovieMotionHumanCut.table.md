# src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.table

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Groups authored cut rows by target into an action-law interrupts table through src/internal/action-cuts/defineHumanCuts.ts#defineHumanCuts and its defineHumanCutRow helper.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCut.table delegates to defineHumanCuts and defineHumanCutRow, which only bucket the declared rows by target and substitute the shared window, blend, kind and entry data; the Motion compiler evaluates the table.
