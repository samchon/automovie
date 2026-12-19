# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.perturb

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Compiles once through AutoMovieMotionCompiler.human a physical answerForce composition on the entered base with the authored outcome mapped to the force operand, using PUSH_INTERRUPTS and an all-time reflex cut table; the Motion compiler solves the physical response.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanReaction.perturb maps the outcome and optional partner/fulcrum/on values into an answerForce declaration, sets the operation length, and passes it to the compiled composition; no force or balance computation runs locally.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanReaction.perturb declares: Compiles once through AutoMovieMotionCompiler.human a physical answerForce composition on the entered base with the authored outcome mapped to the force operand, using PUSH_INTERRUPTS and an all-time reflex cut table; the Motion compiler solves the physical The public SDK test packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.test.ts ("records both feet and the seat", "sport balance recovery plan", "Start the capture response at the scheduled disturbance cue") exercises this behavior through the public SDK and checks the compiled result.
