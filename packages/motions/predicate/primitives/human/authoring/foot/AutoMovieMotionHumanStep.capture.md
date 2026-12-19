# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.capture

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares answering a push by resisting and stepping when needed as an answerForce operation with outcome resist, carrying the authored impulse, push instant and standing end.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function builds the literal answerForce declaration mapping the authored time and end to start and end fields and calls no helper; the Motion compiler evaluates the impulse response and any step.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanStep.capture declares: It declares answering a push by resisting and stepping when needed as an answerForce operation with outcome resist, carrying the authored impulse, push instant and standing end. The public SDK test packages/motions/src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.test.ts ("AutoMovieMotionHumanStep declarations", "capture resists a push with planted feet and refuses one beyond capture") compiles AutoMovieMotionHumanStep.capture, checks planted feet, chest displacement, and the beyond-capture parameter refusal naming the outcome, and shared verdicts and determinism; the public feature case reaction-balance-recovery and AutoMovieMotionHumanReaction.test.ts ("sport balance recovery plan", "Start the capture response at the scheduled disturbance cue") also verify capture outcomes and refusals.
