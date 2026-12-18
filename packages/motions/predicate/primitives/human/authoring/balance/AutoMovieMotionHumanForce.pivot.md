# src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.pivot

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the drawn body's turn over the thrower's fulcrum as an answerForce operation with outcome drawn, start, end and the authored over fields naming thrower and meeting regions.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function only destructures start and end from the authored pivot props and assembles the literal answerForce declaration; it invokes no helper and delegates the drawn turn to the Motion compiler.
