# src/primitives/human/authoring/variation/AutoMovieMotionHumanDefaults.ts#AutoMovieMotionHumanDefaults.number

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a numeric default declaration { type: "default", ...props } or reads the occurrence's number through src/internal/defaults/defaultsNumber.ts#defaultsNumber, the compiler-shared default reader used by prepareHumanClosure and prepareKeepClear.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanDefaults.number delegates the occurrence form to defaultsNumber, which calls defaultsValue to select the occurrence override or apply the entry's declared body or load scaling from HUMAN_DEFAULT_ENTRIES; only the declared default value is resolved and no motion is solved.
