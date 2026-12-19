# src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.ts#AutoMovieMotionHumanCut.row

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an interrupt row through src/internal/action-cuts/defineHumanCutRow.ts#defineHumanCutRow, resolving named windows from HUMAN_CUT_WINDOWS and named blends from the defaults table while preserving authored values.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCut.row calls defineHumanCutRow, which translates window and blend names into the shared data tables and sets the inertialize and start defaults; it computes no cut behavior.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCut.row resolves one cut row's named window and blend while preserving authored overrides. The public SDK test 'resolves a named window and blend in a row while keeping authored overrides' in packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanCut.test.ts verifies default resolution and that explicit window or blend values remain as authored.
