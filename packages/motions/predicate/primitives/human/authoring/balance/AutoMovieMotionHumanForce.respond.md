# src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.ts#AutoMovieMotionHumanForce.respond

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares the body's answer to sustained forces as an answerForce operation over the authored window whose outcome the forces decide when absent, so the Motion compiler resolves leaning, resisting or base break.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It directly returns the literal answerForce declaration with its props spread unchanged and calls no private calculation; the forces and resulting response are evaluated by the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanForce.respond declares: It declares the body's answer to sustained forces as an answerForce operation over the authored window whose outcome the forces decide when absent, so the Motion compiler resolves leaning, resisting or base break. The public SDK tests packages/motions/src/primitives/human/authoring/balance/AutoMovieMotionHumanForce.test.ts ("AutoMovieMotionHumanForce declarations", "respond absorbs a push over planted feet and steps for a push past them", "respond draws a body along the pull until its base breaks") compile AutoMovieMotionHumanForce.respond for absorb, step and drawn outcomes, check planted feet, tipped and caught timing, mismatch refusals for outcome and push, and shared verdicts and determinism; the public feature cases reaction-stagger-ahead and reaction-stagger-side and AutoMovieMotionHumanReaction.test.ts ("AutoMovieMotionHumanReaction.stagger", "Catch a stated push with recovery steps, and refuse one no steps catch") verify the same response laws.
