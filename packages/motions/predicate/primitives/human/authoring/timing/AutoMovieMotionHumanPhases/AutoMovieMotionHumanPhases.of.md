# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.of

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the sequence timing that src/internal/phase-clock/declareHumanReachPhases.ts#declareHumanReachPhases declares for one reach: delay, approach, hold and release; the Motion compiler times it when `compiler.motion.prepare` compiles the performance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.of only forwards the spec to declareHumanReachPhases, which names the reach's phases and aliases; it places no instant and checks no length.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.of times one reach. The public SDK test packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts ("of declares one reach whose compiled clock places delay, approach, hold and release in order, the same on every compile") compiles delay 0.2, approach 0.4, hold 0.3 and release 0.25 and asserts approach at 0.2 s, contact and its alias offered at 0.6 s, release at 0.9 s and the end at 1.15 s, the same events and end on a second compile, and an end of 0.8 s for an approach of 0.4 with no release. "of refuses through the compiler a negative approach, a clock of no length and a name that repeats an instant" asserts a negative approach is a parameter finding whose path ends in length, a zero approach is refused on phases, and a contact alias named approach is a parameter finding.
