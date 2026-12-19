# src/primitives/human/perform/AutoMovieMotionTracks.ts#AutoMovieMotionTracks.hydrate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback sample reader. Indexes the baked samples into constant-time lookup through src/internal/motion-tracks/hydrateMotionTracks.ts#hydrateMotionTracks and returns the playback reader with its verdict packet.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionTracks.hydrate calls hydrateMotionTracks, which builds a Map, rejects duplicate sample times and returns a lookup closure; it stores and reads supplied snapshots only, computing no motion values.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionTracks.hydrate declares: Motion playback sample reader. Indexes the baked samples into constant-time lookup through src/internal/motion-tracks/hydrateMotionTracks.ts#hydrateMotionTracks and returns the playback reader with its verdict packet. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
