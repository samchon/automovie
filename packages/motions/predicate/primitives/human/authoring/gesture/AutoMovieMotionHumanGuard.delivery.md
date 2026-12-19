# src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.ts#AutoMovieMotionHumanGuard.delivery

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entered phase declaration with hand interval ranges, least and otherwise bounds; the compiler time-orders blows in a combination.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Copies the authored family, contact, side, ranges, share, least and lone values into the entered declaration without evaluating intervals.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGuard.delivery times a blow from its launch to its contact. A blow thrown alone takes its lone delivery. A blow that follows another takes the interval of the hands used. The public SDK test "delivery times a lone blow within its stated range, so a slower range lands later, and times a follow-up from the blow before by the stated interval", in `packages/motions/src/primitives/human/authoring/gesture/AutoMovieMotionHumanGuard.test.ts`, gives this length to the phase before an act's `impact`, on `m-average`. It requires:

- `quick`: alone, with a lone delivery of 0.3 to 0.45 s, `impact` falls within that range of the act's start;
- `later`: alone, with a lone delivery of 0.6 to 0.8 s, `impact` falls later than with the quicker one;
- `interval`: after a lead-hand jab thrown from `AutoMovieMotionHumanStrike.guard`, with the side `stance("lead")`, the act's `impact` follows the jab's `impact` within the same-hand interval of 0.5 to 0.6 s.

`quick` and `later` pass. `interval` fails at HEAD because the guard is refused (#5414) and the jab's strike has no service (#5396). The jab's glove hold is also refused, because the arm is not at the guard when the jab starts.

The test does not measure the alternating-hand interval, the `least` bound, or a `share` of the delivery.
