# src/templates/interaction/grappling/AutoMovieMotionGrappling.ts#AutoMovieMotionGrappling.hold

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Several ends take hold together. `gripped` calls `AutoMovieMotionContact.hold` for each of them and `AutoMovieMotionClosing.close` for the members that close behind it. Returns are `AutoMovieMotionReach.bring`.

All ends arrive at `contact`, and all members have closed at `closed`. Both moments count authored durations, so one drawn time serves every end.

With `lasts` as `null` the grips stay open, and neither `leaves` nor `end` nor a return exists. The author states which end takes which part of a person or a load. Resistance and leverage are not worked out here.

In `src/templates/interaction/grappling/AutoMovieMotionGrappling.test.ts`, "a hold leaves the partner where it is and lets go" fails if a grip outlasts `leaves`, "a hold lasts until the partner has been drawn to a place and kept there" fails if it ends early, "an open-ended hold cannot start its return at another act's leaves" fails if an open hold publishes or borrows that moment, and "the holder keeps its bearing as its jaw takes the cube" fails if the closing members move the stance.

- satisfied: true
