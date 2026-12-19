# src/primitives/human/perform/AutoMovieMotionTracks.ts#AutoMovieMotionTracks.IPlayback.time

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Looks up the exact baked sample at the requested second from the hydrated style-independent sample index, throwing a RangeError when the second was not supplied.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionTracks.IPlayback.time is the hydrated playback closure derived from hydrateMotionTracks' Map lookup; it reads an existing sample snapshot and evaluates nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionTracks.IPlayback.time returns the exact borrowed sample baked for a requested film second. The public SDK test 'hydrates exact sample lookup and refuses duplicate or missing seconds' in packages/motions/src/primitives/human/perform/AutoMovieMotionTracks.test.ts verifies that baked start and end samples are returned at their exact seconds and that a second outside the baked set throws RangeError.
