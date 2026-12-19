# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.board

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares stepping onto, off or between moving supports as a board operation carrying the authored landings, first foot, instants and grips, with the Motion compiler deciding the boarding contacts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function emits the literal board declaration from props unchanged and invokes no helper or calculation; moving-support alignment remains compiler work.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.board declares: It declares stepping onto, off or between moving supports as a board operation carrying the authored landings, first foot, instants and grips, with the Motion compiler deciding the boarding contacts. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
