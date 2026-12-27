# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.play

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`leg-solving/playSteps.ts` follows the timed staging's dependency order. The declared motions, contact and load constraints, earlier leg and bounds on the requested interval decide which steps must run. Bodies enter by their staging indices.

When a frame relation fixes the position of a point on the root, `mass-leading/wishMass.ts` uses the corrected joints from the preceding round to locate the centre relative to the solved root. Directions already covered by explicit mass goals remain covered. Flight and contact with an articulated link keep their own placement rules.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

For a free contact, `playSteps` calls `meetContacts`. The target branch in `contact-resting/meetTarget.ts` passes both the declared time tolerance and Geometry's `FRAME_STEP` of 1/30 s to `MeetingTime.find`. Derive search spacing from the relative motion and the requested accuracy.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

`playSteps` can skip finished steps and return early when the schedule needs revision. The contact search still takes its step from the picture rate. Bound the probes by the changes in the contact path and check the probe count independently of playback rate.

`mass-leading/isRootSettled.ts` finds the bodies whose goals state the place of the root at both ends of an interval while the same contacts bear it. The mass of such a body follows from its declared way, so it asks for no solve of its own. Each case of `mass-leading/moveMasses.test.ts` moves a root 5 cm aside and back. Counted as pose solves / mass movements / checks:

| Body | Before | After |
| --- | --- | --- |
| Two feet, knees bent | 26 / 1 / 8 | 6 / 0 / 4 |
| Two feet, knees straight | 21 / 1 / 6 | 6 / 0 / 4 |
| Four legs, knees bent | 41 / 1 / 8 | 15 / 0 / 9 |
| Four legs, knees straight | 20 / 1 / 7 | 7 / 0 / 4 |
| Carriage without joints | 6 / 1 / 5 | 4 / 0 / 3 |

A stated way that the contacts do not bear costs more. `findTipped` sees the body tip over in the first check and lets the mass lead from the next round on, which begins like a first one. The carriage asked 0.15 m aside takes 28 solves instead of 27. Two feet asked 0.3 m aside take about 62 instead of about 40. Without that round the support stayed missed by 0.0227 m and 0.455 m.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/internal/mass-leading/revisedMass.test.ts` checks the implied centre of two equal masses when a hinge turns, with the root turned or straight and the frame order reversed. An unrelated correction, an open translation and a distal contact leave the original target alone. This check reaches the mass wish inside a step.

The [play test](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsStepPlaying.test.ts#L79-L108) replaces both the person and excavator statements with two instants. Only the custom hinge has a keyed bend. The assertions check the played tag and a lower bound on piece count. Check actual composed poses, timing and findings from active steps on unrelated rigs at different scales and orientations.

- satisfied: false

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.move

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The timed staging gives the holding and rolling dependencies. `playMovement` composes the caller's stated motion, additions, corrections and loose runs according to these dependencies and the supplied movement layers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`playMovement` reaches `walkRolling` through `layRolling`, `SurfaceRolling.roll` and `rollBody`. The rolling integrator averages endpoint rates but starts each interval with at least two steps and at least one per 1/30 s. Derive the subdivision bound from the driven coordinates, rotation and requested tolerances.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

The caller can supply previously made layers for reuse. When a rolling layer needs recomputation, `surface-rolling/walkRolling.ts` allocates its initial steps from the interval length and `FRAME_STEP`. Bound that work by motion changes, and measure the steps on long slow spans as well as rapid turns.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [move call](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsStepPlaying.test.ts#L110-L124) starts with `MovementWriting.stand`, empty additions and no corrections, masses or runs. It requires success and one piece per body. Check the values composed from nonempty layers, including a holder transition and rolling on differently oriented rigs.

- satisfied: false

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.finish

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The caller supplies a movement, body indices and a cut second. A mass interval depends on all body indices it lists. The operation reads no rig geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`finishMovement` cuts the selected bodies' stated, correction, raised and played pieces. It drops entries starting at or after the cut, shortens led intervals and any mass shared with a selected body, and keeps a selected takeover only before the cut. Additions remain available for recomposition.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

The interval test reuses an earlier complete interval. `cutPieces` returns the original entry for an unchanged span. The function rebuilds the selected layers from the input without a solve. The caller explicitly requests removal of the later portion.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [service case](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsStepPlaying.test.ts#L88-L129) checks only that any remaining body-zero pieces end by one second. The [compiler's two public finish cases](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/compiler/src/internal/staging-compilation/changedBodies.test.ts#L79-L111) cut a different, layered two-body movement at two seconds and at zero. They compare the four piece lists, surviving scalar coefficients, the unselected body, led and mass ends, takeover records and addition identity. The zero cut retains only the other body's piece.

- satisfied: true

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.untested

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The staging supplies statement addresses, locations, optional goals and conditions and requested report fields. The written motion supplies the digest and interval.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`untestedReport` emits one answer over the whole motion interval per resolved statement in order. It marks optional goals and conditions as wishes. The corrections and comfort fields are empty arrays when requested and null otherwise.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

The report is built from the two supplied records without reading a pose or checking constraints. Each answer names the missing movement report as the reason for the untested outcome.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [report assertions](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsStepPlaying.test.ts#L131-L135) compare the staging id and apply nested `every` checks. Empty statements or answers would pass. Compare the exact addresses and one answer per statement, including the interval and missing reason, with different statement kinds and report requests.

- satisfied: false

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.tell

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The staging id, part label, optional statement address, callback and host hook determine the operation. It reads no body or motion data.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`tellWork` calls the callback directly when the hook is absent. Otherwise it sends a statement event before the callback and sends the same fields with elapsed milliseconds in a `finally` block. The clock contributes only to progress reporting.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

The event and timer belong to the call. Both branches invoke the work once and return its value. The wrapper performs no finding conversion and keeps no result for later calls.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [host test](https://github.com/samchon/automovie/blob/593d341eae51ad94df2567cb7e41975f99035c57/packages/kinematics/src/services/AutoMovieKinematicsStepPlaying.test.ts#L21-L37) runs once before any staging loop. It checks the return value, two events and selected fields of the first event. Check event order around the callback, the second event's elapsed field, a null address and a host without a listener.

- satisfied: false
