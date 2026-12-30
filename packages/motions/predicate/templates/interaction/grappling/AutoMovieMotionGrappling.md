# src/templates/interaction/grappling/AutoMovieMotionGrappling.ts#AutoMovieMotionGrappling.hold

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`leading` gives a joint base the contact interval when the approach resolves to zero. Each `gripped` entry keeps its own member declarations and the same external release, so a named release can move without retiming the approach locally. In `AutoMovieMotionGrappling.test.ts` measure each grip relative to its partner within 0.5% of the gripped feature’s extent and 0.5° for held rotation. The current finite and open holds lack a passing run together.

`internal/statement/gripped.ts` pairs each `Contact.hold` with its optional `Closing.close`. All pairs share `contact`, `closed` and one release. `returned` adds bounds for every withdrawal only on the finite branch. With an open hold there is no `leaves` or `end`, and `borne` receives null. The remaining control must distinguish an interrupted approach from a completed grip and check both partners’ rates at closure and release.

Composes grips on `contact` and `closed` after the authored times and, with a finite `lasts`, a `leaves` moment that releases them and sends the ends back. `lasts: null` keeps them to the end of the staging. Holds, times, stance and returns are inputs and no number or policy is added.

`AutoMovieMotionGrappling.test.ts` plays the sequence, `lasts` by seconds, instant and `null`, non-null `closes`, a `stance` with compiled `bearings`, `lead` 0 and 1 and returns. `AutoMovieMotionGrappling.manner.test.ts` varies the sequence's times through `checkVaried` (both seeds, fresh replay, two table rows) and checks grips and return.

Earlier CI passed all 14 cases in the two cited Motions test files. The current revision remains unverified.

In an earlier run, the varied hold in `AutoMovieMotionGrappling.manner.test.ts` passed. `assertActJoins` checks the expected sequence from contact through closing, release and return on both participants. It compares the pose on both sides and checks each reported rate against the motion on its own side of each beat. Motions still needs a passing full run.

The varied hold now reads both partners from both sides of contact, closing, the middle of the hold and release. It checks each tip against the other and the partner against its own start. The Grappling failures reported in earlier CI remain unresolved.

`grapplingCases.ts` uses the hold for the clinch, a lead at the shoulder and the struggle at the wrist. Those contacts require separate partner and release checks, even when the approach lengths coincide.

In `AutoMovieMotionGrappling.manner.test.ts`, the cut precedes the meeting of the two tips. No hold may begin later in that way. The other pair must make contact and let go on schedule.

- satisfied: false
