# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.flights

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the prop's recorded flights from this.playback.flights(subject), the compiler-prepared launch and impact record.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.flights only forwards the subject lookup to the compiled playback's stored flight list and computes no ballistics.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.flights returns a prop's recorded launch flights in film order. The public SDK test 'reads a launched prop's flight, ball play, hit record and fracture plan' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies the ball's single flight, launch second, published velocity, prop identity, wall contact and the shared displayed prop frame during flight.
