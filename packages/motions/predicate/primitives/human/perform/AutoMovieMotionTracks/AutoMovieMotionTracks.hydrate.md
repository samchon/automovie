# src/primitives/human/perform/AutoMovieMotionTracks.ts#AutoMovieMotionTracks.hydrate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback sample reader. Indexes the baked samples into constant-time lookup through src/internal/motion-tracks/hydrateMotionTracks.ts#hydrateMotionTracks and returns the playback reader with its verdict packet.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionTracks.hydrate calls hydrateMotionTracks, which builds a Map, rejects duplicate sample times and returns a lookup closure; it stores and reads supplied snapshots only, computing no motion values.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionTracks.hydrate indexes baked samples into constant-time lookup with the baked verdict packet. The public SDK test 'hydrates exact sample lookup and refuses duplicate or missing seconds' in packages/motions/src/primitives/human/perform/AutoMovieMotionTracks.test.ts verifies the packet and exact sample references returned at baked times, refusal of duplicate sample times on hydration and a RangeError for an unsampled time.
