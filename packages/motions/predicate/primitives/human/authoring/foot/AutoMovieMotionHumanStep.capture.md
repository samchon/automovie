# src/primitives/human/authoring/foot/AutoMovieMotionHumanStep.ts#AutoMovieMotionHumanStep.capture

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares answering a push by resisting and stepping when needed as an answerForce operation with outcome resist, carrying the authored impulse, push instant and standing end.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function builds the literal answerForce declaration mapping the authored time and end to start and end fields and calls no helper; the Motion compiler evaluates the impulse response and any step.
