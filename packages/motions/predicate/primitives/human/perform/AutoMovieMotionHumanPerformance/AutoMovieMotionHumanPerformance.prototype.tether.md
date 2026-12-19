# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.tether

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the tethers of a prop as stored line readers from this.playback.tether(subject, id).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.tether delegates to the compiled playback's tether reader and computes no catenary or slack geometry.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.tether binds a prop line's world endpoints, line-out length, tautness and drawn points. The public SDK test 'returns a placed prop's rest frame, attachments, articulated state and named sites' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies a presence of a slack three-metre catenary between named prop affordances with sagging interior points and refusal of an absent line id.
