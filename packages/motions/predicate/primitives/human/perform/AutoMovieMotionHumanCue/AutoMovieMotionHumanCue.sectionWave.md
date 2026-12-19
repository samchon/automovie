# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.sectionWave

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns section cues or the refused section from src/internal/motion-compiler/film/cues/placeSectionWaveCues.ts#placeSectionWaveCues for authored seconds or distances, origin and speed.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCue.sectionWave delegates to the Motion compiler's placeSectionWaveCues service and performs no distance/speed arrival calculation in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanCue.sectionWave declares section cues from authored times or from distances with a start second and speed. The public SDK test "reads an untyped saved section wave by distance or by second" in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.test.ts checks both cue forms through the public SDK.
