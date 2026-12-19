# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.preparePerformer

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Binds a performer's body and displayed-world-bone preparation through this.playback.preparePerformer(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.preparePerformer forwards to the compiled playback reader and throws only the playback's unknown-subject error; no body preparation occurs here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanPerformance.prototype.preparePerformer declares preparing the named performer's reader once. The public SDK test in packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts exercises the prepared performer reads through the performance API.
