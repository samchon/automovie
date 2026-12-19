# src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.affect

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares each shown-affect display as pulses named by its kind, taking the kind's authored duration and pulses from the `AFFECT_DISPLAYS` table unless the caller states a duration or amplitude. It hands the layer to the compiler entry point `AutoMovieMotionLayerCompiler.affect`, which admits or refuses each display, and returns that result unchanged.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanSecondary.affect reads `AFFECT_DISPLAYS` as declaration data and copies the caller's kind, time, duration, amplitude and seed into the layer. The admission and its refusals run in `AutoMovieMotionLayerCompiler.affect`, and the pulses are synthesized when the layer is laid.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanSecondary.affect returns a layer of the admitted displays and refuses a display with a duration that is not positive or an amplitude that is not finite. The public SDK tests in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.test.ts` check this. "admits every affect kind with its defaults and keeps explicit duration and amplitude" checks all nine kinds with a positive default duration, an amplitude of 1 and their pulses. It also checks that a stated duration and amplitude are kept, and that a repeated call returns the same layer. "refuses invalid affect displays, keeps the admitted ones and reports their film time" checks the refusal of a zero duration at `duration`, located at its display's film second. It also checks the refusal of an infinite amplitude at `amplitude`, and that a refused display beside an admitted one leaves the admitted one in the layer.
