# src/primitives/human/perform/AutoMovieMotionTracks.ts#AutoMovieMotionTracks.bake

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback sample transfer. Samples the compiled performance's pose and prop readers at the requested film seconds, clones the snapshots and returns them with the verdict inspection packet through src/internal/motion-tracks/bakeMotionTracks.ts#bakeMotionTracks.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionTracks.bake calls bakeMotionTracks, which loops only over the prepared performance's readers and structuredClones their results and reads readHumanVerdictInspection; it neither solves nor retimes motion, and the performance was produced by the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionTracks.bake declares: Motion playback sample transfer. Samples the compiled performance's pose and prop readers at the requested film seconds, clones the snapshots and returns them with the verdict inspection packet through No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
