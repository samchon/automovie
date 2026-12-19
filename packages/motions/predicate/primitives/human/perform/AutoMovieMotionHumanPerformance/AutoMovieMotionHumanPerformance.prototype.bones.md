# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.bones

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the compiled playback's world-bone reader for the named person by delegating to this.playback.bones(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.bones forwards the subject to the compiled playback reader; all bone placement was prepared by the Motion compiler and no bone transform is computed here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanPerformance.prototype.bones declares reading the displayed bones of a performer at a film second. The public SDK test in packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.test.ts ("records both feet and the seat's witness at the knockdown landing") reads the displayed feet and seat witnesses through this reader, and the feature harness checkMotionFeatureCase.test.ts reads the same published pose data for its shared verdicts.
