# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.frame

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns bound display demand readings from this.playback.frame(demand) for the people and props requested at instants.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.frame calls the compiled playback's frame binder and returns its reader or findings; it evaluates no display projection itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanPerformance.prototype.frame declares the displayed frame of a born performer or prop at a film second. The public SDK tests in packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.test.ts and packages/motions/src/executable/cases/feature/ check displayed prop frames through the performance.
