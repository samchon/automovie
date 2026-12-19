# src/templates/expression/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.stagger

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Compiles once through AutoMovieMotionCompiler.human a physical answerForce step composition on the enteredStanding base for the authored target and speed and manner, using AutoMovieMotionHumanForce.respond, PUSH_INTERRUPTS and an all-time reflex cut table; the Motion compiler solves the catch steps.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanReaction.stagger builds the answerForce declaration through AutoMovieMotionHumanForce.respond with the optional target frame, defines operation-length phases and passes them to the compiled composition; no step count or path is computed in the template.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanReaction.stagger promises that a push the steps catch is caught by recovery steps inside the action, and that a push no steps catch reports the fastest one they would. The public SDK test `packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.test.ts` ("Catch a stated push with recovery steps, and refuse one no steps catch") pushes the body at 0.8 m/s from the partner's right palm and requires `tipped` before `caught` and both inside the action, and a foot planted from the start lifting before 1 s. It then pushes at 6 m/s and requires a `parameter` refusal on `phases[0].length.operation.props.outcome` with a range in m/s whose maximum lies between 0.8 and 6, and a push at that maximum to be caught. The test passes since the answer-force range closes each bound on a push that gives the outcome (#5400).
