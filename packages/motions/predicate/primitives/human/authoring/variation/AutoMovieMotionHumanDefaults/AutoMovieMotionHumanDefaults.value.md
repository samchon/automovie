# src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.value

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads one default for the occurrence through src/internal/defaults/defaultsValue.ts#defaultsValue, returning the value and its use record for the key from HUMAN_DEFAULT_ENTRIES.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDefaults.value calls compiler-shared defaultsValue, which selects the latest beneath override or applies the entry's declared stature or load scaling rule from the table and returns fresh data; the helper is part of the compiler's defaults path and performs no motion solve.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanDefaults.value reads a default as this body uses it, with the record to report. The public SDK test packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.test.ts ("scales body and load defaults and reports the derivation") asserts that a body-scaled entry read for the average and the tall body keeps the same value per metre of stature but differs between them, reports a derived source naming its key and is not overridden, and that an unscaled entry read with a 50 kg load equals its plain read, with the entry's value, unit and source type.
