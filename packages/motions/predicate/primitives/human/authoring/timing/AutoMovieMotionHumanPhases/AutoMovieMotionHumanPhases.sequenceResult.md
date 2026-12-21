# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.sequenceResult

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the sequence timing { type: "sequence", props }; the Motion compiler checks the names and lengths and times the phases with the manner and the occurrence tempo when `compiler.motion.prepare` compiles the performance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.sequenceResult wraps the caller's phases, aliases and manner under the sequence tag; it times and checks nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.sequenceResult times named phases. The public SDK test packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts ("sequenceResult declares named phases whose compiled clock keeps fixed phases and scales moving and still phases by the manner") asserts the declaration is { type: "sequence", props } and that with pace 2 a fixed 0.5 s raise keeps its length while a beat-long still hold and a 0.25 s lower are halved, the hold's alias peak at 0.5 s, and that an occurrence tempo of 1.5 stretches the moving phase 1.5 times and leaves the fixed one. "sequenceResult refuses through the compiler a reserved name, a repeated name and phases of no length" asserts timing.props.phases[0].name for start, timing.props.phases[1].name for a repeated name, timing.props.phases[0].length for a negative length, and the axis phases for a clock of no length.
