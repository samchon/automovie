# Check variation

Play the act under a [manner](../action-design/variation.md#characterization) with two seeds and two sets of values. Verify the [required outcomes and shift reports](../action-design/variation.md#required-outcomes) in each performance.

For shifts to individual statements, check whether the manner applies when the statement starts. Include the start of the manner. Exclude a stated end, even if it coincides with the end of staging. With `during.to: null`, include the final instant of staging. Respect cancellation.

With `of`, select by ID regardless of body participation. Check statements, instants without a body, cycles, groups and their descendants. Without `of`, select statements the body participates in.

For `shift.place`, check displacement in the local axes of the first frame of a selected relation, the reference frame of a selected frame goal and the reference frame of a selected point or route path. Include a rotated frame that distinguishes local from world axes. Check that other selected declarations, including surface courses, and all unselected targets receive no direct displacement.

Give two simultaneous manners different displacements for the same frame goal. Verify that the first manner in declaration order supplies the displacement and the compiler reports `ambiguous`. Allow both manners as opponents. Reverse the manners and verify that the displacement changes accordingly.

For `shift.time`, trace the start and end of each selected statement to the instants they reference. Verify that a shared, movable instant shifts once when the manner applies a time shift to the instant or to one or more statements that use it as a boundary. Require it to stay fixed when only conditions or manners referencing it are selected. Check offsets and shares against their dependencies. Require unrelated instants to stay unchanged.

Have two manners select separate statements that share a movable instant. Declare the manners in the opposite order to their statements. With unequal time shifts, verify that the first selected statement in declaration order determines the shift and the compiler reports `conflict`. Verify that reversing only the manners preserves the shift and reversing the statements changes it. With equal shifts, verify that the instant shifts once without that conflict.

Verify that a stated second or an event trigger prevents a time shift. Check for a conflict warning on the stated second and an unsupported finding on the event.

Check `shift.free` on the manner's body throughout its interval. Verify that a seeded manner can vary a free pose even without a selected wish.

Treat overlapping or adjoining wishes for a coordinate as one hold. When the manner starts or ends inside the movement, verify zero free shift throughout any hold that includes that boundary.

For variable draws, choose two seeds that produce distinct values. Check declared bounds and require exact replay of each seed in a fresh compiler session.

On one body, compare distinct occurrences with the same seed, explicit key and distribution. Verify that `per: "body"` repeats the value across occurrences and that `per: "occurrence"` can produce different values.

Check a draw's own seed independently of the manner's seed. For a seeded `per: "body"` draw, require one identifiable body. On a bodyless instant, verify that an independently seeded `per: "body"` draw reports `ambiguous` even with zero deviation or a zero bound. Check that `per: "occurrence"` requires no body.

For valid draws, expect the mean with zero deviation, a zero bound or no applicable seed.

Check selection with a second performer whose act the manner does not select. With no other seed, verify that the second act keeps its means while the selected act varies. Check independently seeded draws against their own seeds.

Vary a table input across two rows. Give the second performer a different value for a separate cue only. Verify that the cue uses that value, the unselected act uses the table’s `otherwise` value and the selected act follows its own row.
