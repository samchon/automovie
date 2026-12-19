# src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.override

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns an IAutoMovieMotionHumanPartDefaults declaration { type: "defaults", props } or prepares the override part through src/internal/motion-compiler/occurrence/prepareDefaults.ts#prepareDefaults, reporting every finding.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDefaults.override emits the literal defaults part for composition or delegates the prepared form to the Motion compiler's prepareDefaults service; it neither validates nor applies overrides outside the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanDefaults.override declares: Returns an IAutoMovieMotionHumanPartDefaults declaration { type: "defaults", props } or prepares the override part through src/internal/motion-compiler/occurrence/prepareDefaults.ts#prepareDefaults, reporting every finding. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
