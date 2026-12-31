# Check variation

Play the act under a [manner](../action-design/variation.md#characterization) with two seeds and two sets of values. Verify [required outcomes and shift reports](../action-design/variation.md#required-outcomes) in each performance.

- Check selection at each statement's start. Include the manner's start and exclude its stated end. With `during.to: null`, include the final staging instant. Respect cancellation.
- Check that `of` selects by ID regardless of body, including bodyless instants and descendants of cycles and groups. Without it, check body participation.
- Check `shift.place` in the target's reference axes. Keep surface courses and unselected targets free of direct displacement.
- For competing place shifts, verify that the first declared manner wins, the finding is `ambiguous` and both manners appear as opponents.
- Check that `shift.time` moves a shared instant once, preserves dependent offsets and shares, and leaves unrelated instants fixed. Check conflicts and unsupported triggers.
- Verify zero `shift.free` throughout adjoining or overlapping holds, including manner boundaries.
- Check draw bounds, independent seeds, exact replay in a fresh session, body and occurrence scopes, and table values for selected and unselected acts.
