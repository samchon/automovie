# src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.entries

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns fresh copies of every default entry through structuredClone of src/internal/defaults/HUMAN_DEFAULT_ENTRIES.ts#HUMAN_DEFAULT_ENTRIES, exposing the declared value, unit, basis and scaling metadata.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDefaults.entries clones the authored defaults table and calls no calculation; the table holds the cited, derived or provisional source data supplied to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanDefaults.entries declares: Returns fresh copies of every default entry through structuredClone of src/internal/defaults/HUMAN_DEFAULT_ENTRIES.ts#HUMAN_DEFAULT_ENTRIES, exposing the declared value, unit, basis and scaling metadata. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
