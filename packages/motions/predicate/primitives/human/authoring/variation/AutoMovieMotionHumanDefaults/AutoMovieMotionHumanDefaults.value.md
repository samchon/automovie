# src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.value

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Reads one default for the occurrence through src/internal/defaults/defaultsValue.ts#defaultsValue, returning the value and its use record for the key from HUMAN_DEFAULT_ENTRIES.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDefaults.value calls compiler-shared defaultsValue, which selects the latest beneath override or applies the entry's declared stature or load scaling rule from the table and returns fresh data; the helper is part of the compiler's defaults path and performs no motion solve.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanDefaults.value reads one default for an occurrence and reports its use record. The public SDK test 'scales body and load defaults and reports the derivation' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.test.ts verifies that body-scaled defaults scale with stature, unscaled defaults ignore load, and the use record reports derivation and override state; the override test reads the overridden value and cited source through the same function.
