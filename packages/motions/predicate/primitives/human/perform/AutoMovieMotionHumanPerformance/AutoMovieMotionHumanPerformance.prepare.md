# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prepare

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns a result value wrapping an AutoMovieMotionHumanPerformance constructed from the supplied input and its compiled film playback, with warnings and errors exposed as findings.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prepare constructs the performance, whose constructor calls AutoMovieMotionCompiler.film(input), and formats its errors and warnings into IAutoMovieResult; it plans nothing itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prepare declares: Motion playback reader. Returns a result value wrapping an AutoMovieMotionHumanPerformance constructed from the supplied input and its compiled film playback, with warnings and errors exposed as findings. The public SDK test packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts ("a cue reaches the cued entity"); packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.test.ts ("records both feet and the seat", "sport balance recovery plan", "Start the capture response at the scheduled disturbance cue") exercises this behavior through the public SDK and checks the compiled result.
