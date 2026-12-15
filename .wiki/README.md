# AutoMovie performance

## PR #5159

Start with the [measurements and open work](optimization/performance-5159.md) for [PR #5159](https://github.com/samchon/automovie/pull/5159). It includes the human skin work from [PR #5160](https://github.com/samchon/automovie/pull/5160). Match each result to its revision before comparing runs.

| Question | Start here |
| --- | --- |
| Which motion costs changed on the same inputs? | [Motion results](optimization/performance-5159.md#motion-results) and [how to compare CI profiles](ci/motion-profiles.md#pr-5159-preparation-costs) |
| Where can preparation avoid repeated work? | [Shared primitives](optimization/motion-primitives.md), [arm candidates](optimization/motion-arm-candidates.md), [arm keys](optimization/motion-key-planning.md), [curve evaluation](optimization/motion-curve-evaluation.md) and [floor support](optimization/floor-support.md) |
| Which proposed optimizations should we measure? | [Work counts and reasons to reject a shortcut](optimization/motion-source-survey.md) and [independent comparisons with animation and solver implementations](optimization/motion-methods-survey.md) |
| Which scenes exceeded the time limit? | [Website CPU samples and profile timeouts](optimization/performance-5159.md#website-cpu-samples) and [the separate 100 ms target for ordinary actions](optimization/handover.md#can-ordinary-actions-prepare-in-under-100-ms) |
| Which tests ran on each revision? | [Unit and integration results](optimization/performance-5159.md#unit-and-integration-results) and [core test coverage](optimization/core-tests.md) |
| What remains for the human model? | [Skin preparation and rendering](optimization/performance-5159.md#skin-preparation-and-rendering) and [readback and clone identity](oss/render-readback-and-clone-identity.md) |
| Which upstream implementations inform the design? | [Source comparisons](optimization/performance-5159.md#source-comparisons), [sampling](oss/precompute-sampling.md) and the [open-source index](oss/README.md) |
| How does AutoMovie compare with Godot? | [Shared tasks](optimization/godot-comparison.md#shared), [AutoMovie only](optimization/godot-comparison.md#automovie-only) and [Godot only](optimization/godot-comparison.md#godot-only) |

## Earlier work

The [December 14 handover](optimization/handover.md) and [next session brief](optimization/handover.md#next-session-brief) describe [PR #5016](https://github.com/samchon/automovie/pull/5016).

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

Git ignores new files under `.wiki`. Track each new page explicitly with `git add -f -- .wiki/<path>`.
