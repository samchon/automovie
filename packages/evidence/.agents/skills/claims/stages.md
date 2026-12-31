# Activate claims by stage

Check a layer only in `evidence`, except for discovery and outline checks below.

- Keep discovery active and earlier contracts selectable while this layer or any later layer on its route is in `evidence`.
- With [both outline contracts](layouts.md#outline-contracts), check the outline's duties at its own stage or, if unspecified, at the layer stage. At the layer stage, match files to outline entries one to one.
- Without either contract, check an existing outline at every stage. Require each file to belong to exactly one outline H2.

Leave reviews unread in `disabled` and `complete`. In `evidence`, include review claims only when a review contract exists and [review selection](layouts.md#review-rounds) finds a current review, verdict or legacy round.

## Empty targets

Determine whether the host claim is active before checking [target selection](../../../src/internal/manuscript/isCitable.ts).

Never count an inactive claim as proof or activate a disabled stage solely because its target is mandatory.

For an active claim, keep a citation with `exclusion: false` active even when it selects no files. Require the checker to report the missing target.

Defer an empty citation only if it permits exclusion. Reevaluate it when the selection changes.

Reject a development source that declares neither a checklist nor a citation. Reject story citations when no story is configured.

Keep each development source's checklists and active citations when another citation is deferred.

If the source has no checklist and all its citations are deferred, retain its disabled claim until a target appears.
