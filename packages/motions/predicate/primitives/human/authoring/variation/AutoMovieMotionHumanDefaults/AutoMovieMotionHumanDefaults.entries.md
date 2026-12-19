# src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.entries

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns fresh copies of every default entry through structuredClone of src/internal/defaults/HUMAN_DEFAULT_ENTRIES.ts#HUMAN_DEFAULT_ENTRIES, exposing the declared value, unit, basis and scaling metadata.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDefaults.entries clones the authored defaults table and calls no calculation; the table holds the cited, derived or provisional source data supplied to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanDefaults.entries returns fresh cloned default declarations for the compiler. The public SDK test 'returns fresh copies of every default entry with its source metadata' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.test.ts verifies that each returned key matches its entry key, numeric values are finite or array values are nonempty, the admitted source kinds are present, and mutating one returned entry leaves the next call unchanged.
