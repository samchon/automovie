# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.play

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the named ball's holds, launches and contacts from this.playback.play(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.play forwards the ball subject to the compiled playback's play record and computes no sport outcome or flight event.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.play returns a ball's holds, launches and contacts in film order. The public SDK test 'reads a launched prop's flight, ball play, hit record and fracture plan' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies the ball play identity, a launch event, a prop contact event and an empty event list for a ball that is never held or launched.
