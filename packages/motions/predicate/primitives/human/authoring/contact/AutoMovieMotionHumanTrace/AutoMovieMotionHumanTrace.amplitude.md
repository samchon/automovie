# src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.ts#AutoMovieMotionHumanTrace.amplitude

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns a fresh nominal trace amplitude range with its authored path scatter for compiler consumption.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Constructs a fresh literal range record from the caller's nominal amplitude and scatter without reading poses or scaling paths.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"amplitude returns a fresh nominal trace range with its path scatter"` in `packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts` exercises `AutoMovieMotionHumanTrace.amplitude` and verifies the returned range values and fresh object allocation.
