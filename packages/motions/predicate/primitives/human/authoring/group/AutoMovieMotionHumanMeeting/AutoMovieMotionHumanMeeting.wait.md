# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.wait

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns an `until` phase length that ends after a partner event plus delay or after a reaction latency; the Motion compiler resolves the partner event time and the phase length.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it emits literal `until` fields, using the given delay or a latency reference named from `partner` and `event`, without reading any live event.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanMeeting.wait` keeps its promise: Motion primitive. It returns an `until` phase length that ends after a partner event plus delay or after a reaction latency; the Motion compiler resolves the partner event time and the phase length. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
