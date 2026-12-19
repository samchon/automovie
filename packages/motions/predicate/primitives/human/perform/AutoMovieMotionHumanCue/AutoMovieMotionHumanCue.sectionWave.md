# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.sectionWave

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns section cues or the refused section from src/internal/motion-compiler/film/cues/placeSectionWaveCues.ts#placeSectionWaveCues for authored seconds or distances, origin and speed.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCue.sectionWave delegates to the Motion compiler's placeSectionWaveCues service and performs no distance/speed arrival calculation in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCue.sectionWave declares: Returns section cues or the refused section from src/internal/motion-compiler/film/cues/placeSectionWaveCues.ts#placeSectionWaveCues for authored seconds or distances, origin and speed. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
