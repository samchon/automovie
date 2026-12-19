# src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.phase

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a phase-cut row through src/internal/action-cuts/defineHumanPhaseCut.ts#defineHumanPhaseCut with the authored target, marker, window, blend and keep values and defaults; the Motion compiler resolves cuts.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCut.phase delegates to defineHumanPhaseCut, which copies parameters into a phase row with default window, entry, blend and kept stance foot; no timing or transition calculation occurs.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCut.phase builds a phase cut with its default marker, blend and keep behavior while admitting authored overrides. The public SDK test 'builds a phase cut with its default marker, blend and keep, admitting overrides' in packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.test.ts verifies defaults, kind tagging and overrides on the returned cut.
