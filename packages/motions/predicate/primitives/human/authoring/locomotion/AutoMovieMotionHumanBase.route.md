# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.route

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the length of a phase of a bound route as an operation-length reference naming the travel operation and optional start and end events for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It returns the literal operation length record with the chosen span spread beside the travel and performs no helper work or duration computation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.route declares: It declares the length of a phase of a bound route as an operation-length reference naming the travel operation and optional start and end events for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("route sizes a travel phase from the walk it plans, including a pass span") verifies AutoMovieMotionHumanBase.route through AutoMovieMotionCompiler.human by sizing the two legs of a route with a pass from its pass event, compiling the travel to its target end, and checking the deterministic continuous in-range motion.
