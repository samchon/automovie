# src/primitives/human/perform/AutoMovieMotionHumanEvaluator.ts#AutoMovieMotionHumanEvaluator.prepareRead

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the prepared-motion posture reader from src/internal/evaluator/evaluatorPrepareRead.ts#evaluatorPrepareRead for the body and compiled motion, reading tracks and live inputs at action seconds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanEvaluator.prepareRead calls evaluatorPrepareRead, which prepares step readers through prepareEvaluation and preparePlantPreparedPosture in the Motion compiler's evaluator path; it reads a compiled motion and never plans, fits or retimes the film.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanEvaluator.prepareRead declares: Motion playback reader. Returns the prepared-motion posture reader from src/internal/evaluator/evaluatorPrepareRead.ts#evaluatorPrepareRead for the body and compiled motion, reading tracks and live inputs at action seconds. The public SDK test packages/motions/src/primitives/human/authoring/contact/AutoMovieMotionHumanTrace.test.ts ("trace commands prepared in a context", "A swipe puts the index pad on the screen", "A held tool"); packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts ("crouch prepares its requested balance at the named hold", "a shoulder glance recruits the trunk beyond the ordinary look field", "seated hold shares the turn and return cues and refuses a standing entry") exercises this behavior through the public SDK and checks the compiled result.
