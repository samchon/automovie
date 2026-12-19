# src/primitives/human/perform/AutoMovieMotionHumanStyle.ts#AutoMovieMotionHumanStyle.reaches

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the declared reach report for each style preference against an action family and its parameters, consulting src/internal/human-performance-reading/human-performance-style/admits.ts#admits for the manner vocabulary table.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanStyle.reaches inspects only the supplied family, authored params and style record using admits' static vocabulary lookup; it returns applied, explicit or unsupported records and derives no pose, timing or body-dependent value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanStyle.reaches declares which style and skill preferences each action family honors, which ones its parameters fix explicitly, and which it does not support. The public SDK tests in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanStyle.test.ts exercise the reached, explicit and unsupported outcomes for each action family through the public SDK.
