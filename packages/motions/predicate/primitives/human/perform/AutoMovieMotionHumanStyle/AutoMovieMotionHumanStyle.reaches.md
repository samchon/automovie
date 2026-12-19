# src/primitives/human/perform/AutoMovieMotionHumanStyle.ts#AutoMovieMotionHumanStyle.reaches

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the declared reach report for each style preference against an action family and its parameters, consulting src/internal/human-performance-reading/human-performance-style/admits.ts#admits for the manner vocabulary table.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanStyle.reaches inspects only the supplied family, authored params and style record using admits' static vocabulary lookup; it returns applied, explicit or unsupported records and derives no pose, timing or body-dependent value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStyle.reaches declares: Returns the declared reach report for each style preference against an action family and its parameters, consulting src/internal/human-performance-reading/human-performance-style/admits.ts#admits for the manner vocabulary table. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
