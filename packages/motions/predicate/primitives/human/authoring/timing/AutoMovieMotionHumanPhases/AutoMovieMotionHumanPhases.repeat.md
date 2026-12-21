# src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.ts#AutoMovieMotionHumanPhases.repeat

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the numbered legs and keys that src/internal/phase-clock/declareRepeatedHumanPhases.ts#declareRepeatedHumanPhases declares as a sequence timing; the Motion compiler times every leg and hold when `compiler.motion.prepare` compiles the performance.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPhases.repeat only forwards the spec to declareRepeatedHumanPhases, which numbers the legs and names their keys; it places no instant and times no phase.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPhases.repeat repeats legs with a key at each instant. The public SDK test packages/motions/src/primitives/human/authoring/timing/AutoMovieMotionHumanPhases.test.ts ("repeat declares numbered legs with their keys, and the compiled clock places each leg and hold") asserts the keys lift1 0, land1 1, lift2 1, land2 1, return 1 and finish 2 for two legs, and that the compiled clock puts lift1, land1, lift2 and land2 at 0.5, 0.75, 0.85 and 1.1 s and ends at 1.4 s. The test "repeat gives a held arrival of a stationary leg the spec's hold on the compiled clock" asserts that zero-second legs with a hold of 0.25 put lift2 0.25 s after lift1.
