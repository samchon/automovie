# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.perturb

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Compiles once through AutoMovieMotionCompiler.human a physical answerForce composition on the entered base with the authored outcome mapped to the force operand, using PUSH_INTERRUPTS and an all-time reflex cut table; the Motion compiler solves the physical response.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanReaction.perturb maps the outcome and optional partner/fulcrum/on values into an answerForce declaration, sets the operation length, and passes it to the compiled composition; no force or balance computation runs locally.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanReaction.perturb promises that a push read from the film is answered as the authored outcome or refused with the impulses that could produce it. The public SDK test `packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.test.ts` ("A small push is absorbed over the planted feet, and a fall it cannot produce refuses") lands a 0.1 N s sternum push at the start and requires a refusal whose feasible range names the least impulse the answer can show; a push of twice that least impulse is absorbed with both feet keeping their two plants, and asking that push for a fall is refused as a `parameter` on the declared `phases[0].length.operation.props.outcome` with a feasible `range`.
