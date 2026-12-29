# Activate claims by stage

Check a layer only in `evidence`, except for discovery and outline checks below.

- Keep discovery active while this layer or any later layer on its route is in `evidence`. Later citations need the earlier contracts to remain selectable.
- With [both outline contracts](layouts.md#outline-contracts), check the outline's duties at its own stage or, if unspecified, at the layer stage. At the layer stage, match files to outline entries one to one.
- Without either contract, check an existing outline at every stage. Each file must belong to exactly one outline H2.

Leave reviews unread in `disabled` and `complete`. In `evidence`, include review claims only when a review contract exists and [review selection](layouts.md#review-rounds) finds a current review, verdict or legacy round.

## Empty targets

When a citation selects no files, disable it only if it permits exclusion. Keep required citations active so the checker reports the missing files.

Reject a development source that declares neither a checklist nor a citation. Reject story citations when no story is configured.

If a source has no checklist and all its citations are temporarily disabled, retain its disabled claim until a target appears.
