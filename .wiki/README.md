# PR #5016 working notes

## Handover

Start with the [December 14 handover](optimization/handover.md), the [100 ms investigation](optimization/handover.md#can-ordinary-actions-prepare-in-under-100-ms) and the [next session brief](optimization/handover.md#next-session-brief). It separates the source changes, the checks that ran on each revision and the work left for verification. Compare the current [PR head](https://github.com/samchon/automovie/pull/5016) with the checkout before using a CI result.

| Question | Start here |
| --- | --- |
| Which public calls changed? | [SDK migration](optimization/remaining.md#public-name-migration), [human actions and presets](oss/template-hints.md#human-action-migration), [entity laws](ci/entity-laws.md) |
| When can the engine skip a search? | [Hot-path audit and OSS specs](oss/audit-and-algorithms.md), [Campaign #5135 OSS & biomechanics specs](oss/campaign-5135-specs.md), [template inputs](oss/template-hints.md#automovie-action-inputs), [contact resolution](oss/template-hints.md#automovie-contact-resolution), [solver study](oss/solver-speed.md) |
| What changed in the 14 candidates and PR review? | [Campaign #5135 progress](optimization/campaign-5135.md), [First implementation](optimization/plan.md#first-implementation-pass), [PR #5016 review draft](optimization/pr-review-draft.md), [proposed skill revisions](optimization/skill-proposals.md), [coverage limits](optimization/remaining.md#source-coverage-beyond-the-14-candidates), [solver structure](optimization/solve-structure.md) |
| Where are the measurements? | [CI profiles (`22f5fc378e` vs `6e5eef9ea8`)](ci/motion-profiles.md), [local comparisons](optimization/rebaseline.md), [measurement order](optimization/remaining.md#measurement-order) |
| Which callers should be traced? | [Motion costs](performance/motion-cost-candidates.md), [motion plan](performance/motion-cost-plan.md), [engine costs](performance/engine-cost-candidates.md), [engine plan](performance/engine-cost-plan.md) |
| How do I reconcile the issue backlog? | [Dossier](issues/dossier.md), [implementation gaps](issues/implementation-gaps.md), [test gaps](issues/test-gaps.md), [dependencies](issues/dependencies.md) |

## Campaign records

The [earlier page index and owner handovers](campaign-history.md) retain prior machine settings, assignments and audit records. The [result migration](result-refactor-handoff.md) has its own handoff. Use the current [repository instructions](../AGENTS.md) for this checkout.

The branch tracks this ignored directory for handovers. Add new pages with `git add -f`. The campaign plans to remove the directory in the final commit before merge.
