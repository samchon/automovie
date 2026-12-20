# src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.ts#AutoMovieMotionHumanSecondary.affect

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The affect layer carries the declared pulse trains and their amplitudes and durations.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanSecondary.affect binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The affect layer carries the declared pulse trains and their amplitudes and durations. The public SDK tests in `packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanSecondary.test.ts` check this. "admits every affect kind with its defaults and keeps explicit duration and amplitude" checks all nine kinds with a positive default duration, an amplitude of 1 and their pulses. It also checks that a stated duration and amplitude are kept, and that a repeated call returns the same layer. "refuses invalid affect displays, keeps the admitted ones and reports their film time" checks the refusal of a zero duration at `duration`, located at its display's film second. It also checks the refusal of an infinite amplitude at `amplitude`, and that a refused display beside an admitted one leaves the admitted one in the layer.
