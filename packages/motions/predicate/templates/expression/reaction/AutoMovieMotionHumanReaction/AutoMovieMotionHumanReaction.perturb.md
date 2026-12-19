# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.perturb

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Compiles once through AutoMovieMotionCompiler.human a physical answerForce composition on the entered base with the authored outcome mapped to the force operand, using PUSH_INTERRUPTS and an all-time reflex cut table; the Motion compiler solves the physical response.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanReaction.perturb maps the outcome and optional partner/fulcrum/on values into an answerForce declaration, sets the operation length, and passes it to the compiled composition; no force or balance computation runs locally.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanReaction.perturb promises that a push read from the film is answered as the authored outcome or refused with the impulses that could produce it. The public SDK test `packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.test.ts` ("A push is absorbed over the planted feet, and an outcome it cannot produce refuses") lands a 0.1 N s sternum push at the start, which the body settles from as it lands, and requires a `parameter` refusal on `phases` with no feasible range because the answer has no length; a 20 N s push is answered over a positive length with both feet keeping their two plants, asking it for a step is refused as a `parameter` on `phases[0].length.operation.props.outcome`, and asking it for a fall is refused on the same axis with a feasible `range`. Since the answer-force service began reporting that range (#5400), the test passes. Its bounds are still being reworked under #5400, so this result can change.
