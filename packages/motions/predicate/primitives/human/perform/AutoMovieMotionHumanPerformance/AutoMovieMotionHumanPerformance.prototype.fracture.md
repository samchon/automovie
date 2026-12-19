# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.fracture

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Stages a recorded hit's replacement through this.playback.fracture(request), returning the compiler-prepared replacement plan or null.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.fracture delegates to the compiled playback's fracture reader and performs no fragmentation geometry or mass calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.fracture declares: Motion playback reader. Stages a recorded hit's replacement through this.playback.fracture(request), returning the compiler-prepared replacement plan or null. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
