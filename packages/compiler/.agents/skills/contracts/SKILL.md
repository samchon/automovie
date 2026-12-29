---
name: contracts
description: Checks public SDK and engine operations and defines contract statements.
---

Answer all three [clauses](clauses.md) for each public service, facade, installer and reader via `evidence.config.ts`.

## Statements

Trace the actual caller path through helpers, aliases, bundles, inherited or proxy members, registrations, callbacks and fallbacks in the current source.

Answer every local H2 clause in `clauses.md` for each unit selected by `evidence.config.ts`. Write one JSDoc `@evidence` tag per clause when configured inline, or one `## @evidence` section per clause under a file-qualified H1 in `predicate/` when `evidenceFiles` is configured. Never use `AGENTS.md` as an evidence host, add extra helper configs or checker machinery, or add `@evidenceExclude`. Trace callable properties or aliases outside a function-only selector through their public callers, and record any independently callable entry without a selected owner as a coverage gap without editing declarations to change discovery.

Cite the local clause path and anchor, implementation path, applicable public tests and observed results. Cover trivial wrappers and constants through their public consumers. Never copy boilerplate, recycle retired statements or infer truth from a prior revision or absent diagnostic.

End with `(satisfied: true)` or `- satisfied: true` only after source review, completed owner implementation and a passing full relevant unit run on a verified implementation revision. Cite that verified implementation revision and run separately from any later statement-only commit.

Preserve genuine uncertainty. Whenever evidence is missing, an applicable test or control is absent, no passing run matches the implementation revision or a counterexample exists, name the function, missing evidence or counterexample, root cause and owner remediation, and end with `(satisfied: false)` or `- satisfied: false`. Never weaken a test, tolerance or gate to turn a statement true.

Check all `pnpm evidence` pages with `--page`. Recheck every public function reaching a changed source or dependency, and fix the implementation rather than the wording.

## Applicability checklist

Use this checklist as a reasoning aid on the function's real call chain. Address only the items that apply and omit irrelevant items instead of writing boilerplate or blanket affirmations.

- Ownership and caller path: verify the operation belongs to this package's charter, delegates out-of-scope work to its owner, calls the actual shared primitive for non-prepared math and fallbacks within a package under [shared design](../../../../../.agents/skills/development/implementation.md#design), holds no hardcoded subject logic while supplying any API-named subject through replaceable declarations, and keeps no `node:` import or `three` dependency outside charter.
- Inputs, outputs and findings: verify domain checks, usable partial results, ordered source-located findings, explicit refusals and reasons for absent values.
- Tolerance and exactness: state each constant, tolerance and limit with its source, unit, scale and boundary outcome, deriving non-spatial limits under [tolerance rules](../../../../../.agents/skills/optimization/solving.md#tolerance) without precision beyond the allocated budget. Apply the inclusive [spatial approximation limits](../../../../../.agents/skills/optimization/spatial-error.md) once to the final composed result by quantity: rotation up to 0.5 degrees including twist, displacement up to 0.5 percent of local reference extent, and size up to 0.5 percent of that reference size's magnitude, using a documented positive characteristic extent only for a zero reference. Enforce explicit contract tolerances, exact events, discrete decisions and physical limits independently with conservative bounds, refining only ambiguous cases and checking just below, at and above each limit.
- Method and alternatives: check whether the inner primitive is already closed-form before targeting callers. Justify the cheapest valid [method](../../../../../.agents/skills/optimization/work.md#method) against alternatives, and for heavy repeated work evaluate direct extrema, recurrences, interpolation or fitted bounds with worst allowed error.
- Avoided work: confirm unrequested outputs, inactive branches, early returns and skipped checks execute zero exclusive work, paired with a positive demanded control where that work runs.
- Reuse, preparation and lifetime: reuse the owning package's prepared structures directly and prepare needed invariants once per relevant dependency change without mandating preparation avoidable by a cheaper direct formula. Serve repeated or multi-time reads directly without first-read preparation of demanded playback state, frame-level reconstruction, scene-key serialization, rediscovering held results or hidden global caches under [storage rules](../../../../../.agents/skills/optimization/reuse.md#decide). Preserve demanded work, outputs and ordered findings, prove zero rebuilds for valid retained work within its owner lifetime while distinguishing fresh requests after eviction or disabled retention at capacity zero, preserve each held reader's answers and findings across edits, eviction and close until released, and verify selective invalidation on local edits and reverts alongside retention bounds and release.
- Measured work and discriminating controls: prove each saving under [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) and [change judgment](../../../../../.agents/skills/optimization/measurement.md#judge-the-change) on the same consumer input with independent output and ordered findings, a deterministic input-derived work upper bound and an unoptimized control exceeding that bound. Separate total calls, distinct inputs or intervals, inner solver iterations and avoidable upstream calls alongside allocations, copies, retained bytes and N versus 2N scaling where applicable, covering cold selection, inner work, prepared reads, edits, fallback and release; claim minimum work only with a lower bound.
