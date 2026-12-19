# src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.ts#AutoMovieMotionHumanMeeting.wait

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns an `until` phase length that ends after a partner event plus delay or after a reaction latency; the Motion compiler resolves the partner event time and the phase length.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper; it emits literal `until` fields, using the given delay or a latency reference named from `partner` and `event`, without reading any live event.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanMeeting.wait yields for a partner event with an authored delay or a reaction-latency declaration. The public SDK tests 'waits for a partner event with a stated delay or the partner's reaction latency' and 'meeting wait waits for the partner event with the authored delay' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanMeeting.test.ts verify the until operation, declared delay, latency source and distinct generated latency clauses.
