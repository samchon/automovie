# src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.phase

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a phase-cut row through src/internal/action-cuts/defineHumanPhaseCut.ts#defineHumanPhaseCut with the authored target, marker, window, blend and keep values and defaults; the Motion compiler resolves cuts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCut.phase delegates to defineHumanPhaseCut, which copies parameters into a phase row with default window, entry, blend and kept stance foot; no timing or transition calculation occurs.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCut.phase declares: Returns a phase-cut row through src/internal/action-cuts/defineHumanPhaseCut.ts#defineHumanPhaseCut with the authored target, marker, window, blend and keep values and defaults; the Motion compiler resolves cuts. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
