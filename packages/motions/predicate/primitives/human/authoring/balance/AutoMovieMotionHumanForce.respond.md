# src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.respond

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the body's answer to sustained forces as an answerForce operation over the authored window with the requested outcome left open, so the Motion compiler resolves leaning, resisting or base break.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It directly returns the literal answerForce declaration with its props spread unchanged and calls no private calculation; the forces and resulting response are evaluated by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanForce.respond declares: It declares the body's answer to sustained forces as an answerForce operation over the authored window with the requested outcome left open, so the Motion compiler resolves leaning, resisting or base break. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.
