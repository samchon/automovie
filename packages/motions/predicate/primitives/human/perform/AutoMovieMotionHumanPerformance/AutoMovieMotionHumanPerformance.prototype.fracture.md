# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.fracture

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Stages a recorded hit's replacement through this.playback.fracture(request), returning the compiler-prepared replacement plan or null.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.fracture delegates to the compiled playback's fracture reader and performs no fragmentation geometry or mass calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.fracture stages a breakaway replacement plan from a recorded hit and budget. The public SDK test 'reads a launched prop's flight, ball play, hit record and fracture plan' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies the plan contact at the hit second, null before the hit, placed fragments and remainder at and after it, and null for an intact budget or missing hit.
