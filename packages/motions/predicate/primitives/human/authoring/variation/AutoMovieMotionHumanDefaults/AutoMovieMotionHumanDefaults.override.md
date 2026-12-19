# src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.override

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartDefaults declaration { type: "defaults", props } or prepares the override part through src/internal/motion-compiler/occurrence/prepareDefaults.ts#prepareDefaults, reporting every finding.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDefaults.override emits the literal defaults part for composition or delegates the prepared form to the Motion compiler's prepareDefaults service; it neither validates nor applies overrides outside the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanDefaults.override declares the defaults operand or prepares cited overrides for an occurrence. The public SDK tests 'applies the latest override part over scaling and reports its citation' and 'declares overrides as a compiler operand and refuses malformed overrides' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.test.ts verify that the latest override wins with a cited source and that unknown keys, blank citations, nonfinite values, mistyped values, out-of-range values and duplicate keys are refused at their paths.
