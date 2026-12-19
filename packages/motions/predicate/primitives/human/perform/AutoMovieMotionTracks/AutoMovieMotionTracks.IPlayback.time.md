# src/primitives/human/perform/AutoMovieMotionTracks.ts#AutoMovieMotionTracks.IPlayback.time

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Looks up the exact baked sample at the requested second from the hydrated style-independent sample index, throwing a RangeError when the second was not supplied.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionTracks.IPlayback.time is the hydrated playback closure derived from hydrateMotionTracks' Map lookup; it reads an existing sample snapshot and evaluates nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionTracks.IPlayback.time declares: Motion playback reader. Looks up the exact baked sample at the requested second from the hydrated style-independent sample index, throwing a RangeError when the second was not supplied. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.
