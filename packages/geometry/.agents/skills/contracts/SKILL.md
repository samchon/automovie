---
name: contracts
description: Checks public engine operations and defines engine evidence statements.
---

Answer both [clauses](clauses.md) for each public Geometry function via `evidence.config.ts`.

## Statements

Trace the actual caller path through helpers, aliases, bundles, registrations, callbacks and fallbacks in the current source.

Answer both local H2 clauses in `clauses.md` for every unit selected by `evidence.config.ts`. Write one JSDoc `@evidence` tag per clause when configured inline, or one `## @evidence` section per clause under a file-qualified H1 in `predicate/` when `evidenceFiles` is configured. Never use `AGENTS.md` as an evidence host, add extra helper configs or checker machinery, or add `@evidenceExclude`. Trace callable properties or aliases outside a function-only selector through their public callers, and record any independently callable entry with no selected owner as a coverage gap without editing declarations to alter discovery.

Cite the local clause path and anchor, implementation path, public test, observed result, passing revision and verification run. Never copy boilerplate, recycle retired statements or infer truth from a prior revision or absent diagnostic.

End with `(satisfied: true)` or `- satisfied: true` only after source review, completed owner implementation and a passing full relevant unit run on the matching revision. Preserve genuine uncertainty: whenever evidence is missing, a test or control is absent, a run does not match the revision or a counterexample exists, name the function, missing evidence or counterexample, root cause and owner remediation, and end with `(satisfied: false)` or `- satisfied: false`. Never weaken a test, tolerance or gate to turn a statement true.

Check all `pnpm evidence` pages with `--page`. Recheck every public function reaching a changed source or dependency, and fix the implementation rather than the wording.

## Applicability checklist

Use this checklist as a reasoning aid on the function's real call chain. Address only the items that apply and omit irrelevant items instead of writing boilerplate or blanket affirmations.

- Ownership and caller path: verify the operation belongs to this package's charter, delegates out-of-scope work to its owner, contains no subject-specific logic, and keeps no module cache, `WeakMap`, `node:` import or `three` dependency outside charter.
- Inputs, outputs and findings: verify domain checks, usable partial results, ordered source-located findings, explicit refusals and reasons for absent values.
- Tolerance and exactness: state each constant, tolerance and limit with its source, unit, scale and boundary outcome. Apply the stated contract tolerance or the inclusive [spatial approximation limits](../../../../../.agents/skills/optimization/spatial-error.md) of 0.5 degrees for rotation and 0.5 percent of local reference extent for position and size, never arbitrary zero or machine precision. Guard discrete decisions and findings with conservative bounds and refine only ambiguous cases.
- Method and alternatives: check whether the primitive is already closed-form before targeting callers. Justify the cheapest valid [method](../../../../../.agents/skills/optimization/work.md#method) against alternatives, and for heavy repeated computations evaluate direct extrema, recurrences, interpolation or fitted bounds with worst allowed error.
- Avoided work: confirm unrequested outputs, inactive branches, early returns and skipped checks execute zero exclusive work.
- Reuse and invalidation: verify identical queries reuse work, local edits skip unchanged spans and recompute only affected pieces, reverted inputs match fresh results and findings without redundant work, and preparation stays within permitted scope.
- Measured work bounds: for applicable costs, measure and separate total calls, distinct inputs or intervals, inner solver iterations and avoidable upstream calls alongside allocations, copies, retained bytes and N versus 2N scaling.
- Discriminating tests and controls: cite public tests with independent expectations, negative controls failing on the unoptimized or broken path, positive controls where work rises when required, and checks at and outside tolerance or refusal limits.
