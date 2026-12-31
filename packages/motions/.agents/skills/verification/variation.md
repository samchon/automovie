# Check variation

Play the act under a [manner](../action-design/variation.md#characterization) with two seeds and two sets of values. Verify [required outcomes and shift reports](../action-design/variation.md#required-outcomes) in each performance.

For shifts to individual statements, check whether the manner applies when the statement starts. Include the manner's start, exclude a stated end even at the end of staging, include the final instant of staging when `during.to: null`, and respect cancellation.

With `of`, select by ID regardless of body participation across statements, bodyless instants, cycles, groups and their descendants. Without `of`, select statements the body participates in.

For `shift.place`, check displacement in the local axes of the first frame of a selected relation, the reference frame of a selected frame goal and the reference frame of a selected point or route path. Use a rotated frame to distinguish local from world axes. Verify that other selected declarations, including surface courses, and all unselected targets receive no direct displacement.

Give two simultaneous manners different displacements for the same frame goal. Verify that the first manner in declaration order supplies the displacement, the compiler reports `ambiguous`, both manners appear as opponents and reversing the manners changes the displacement.

For `shift.time`, trace the start and end of each selected statement to referenced instants. Verify that a shared movable instant shifts once when the manner shifts it directly or via a statement using it as a boundary, stays fixed when only conditions or manners referencing it are selected, preserves offsets and shares against dependencies and leaves unrelated instants unchanged.

Have two manners select separate statements sharing a movable instant, declared in the opposite order to their statements. With unequal shifts, verify that the first selected statement in declaration order wins, the compiler reports `conflict`, reversing only the manners preserves the shift and reversing the statements changes it. With equal shifts, verify that the instant shifts once without that conflict.

Verify that a stated second or event trigger prevents a time shift, producing a conflict warning on the stated second and an unsupported finding on the event.

Check `shift.free` on the manner's body throughout its interval. Verify that a seeded manner varies a free pose even without a selected wish. Treat overlapping or adjoining wishes for a coordinate as one hold, and verify zero free shift throughout any hold including a manner boundary.

For variable draws, pick two seeds producing distinct values. Check declared bounds and require exact replay in a fresh compiler session. On one body with the same seed, explicit key and distribution across occurrences, verify that `per: "body"` repeats the value while `per: "occurrence"` can vary.

Check a draw's own seed independently of the manner's seed. Require one identifiable body for a seeded `per: "body"` draw, verify that an independently seeded `per: "body"` draw on a bodyless instant reports `ambiguous` even with zero deviation or zero bound, and verify that `per: "occurrence"` requires no body. For valid draws, expect the mean with zero deviation, zero bound or no applicable seed.

Check selection with a second performer whose act the manner does not select. With no other seed, verify that the second act keeps its means while the selected act varies, and check independently seeded draws against their own seeds.

Vary a table input across two rows and give the second performer a different value for a separate cue only. Verify that the cue uses that value, the unselected act uses the table's `otherwise` value and the selected act follows its own row.
