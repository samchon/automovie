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

Geometry, Kinematics and Physics only. For each operation, list every method below and every principle in the linked optimization pages by name, verdict and concrete reason. Mark a missing optimization false immediately and give the counterexample and responsible owner.

- [Eliminate work first](../../../../../.agents/skills/optimization/work.md). Check demand, early exits, staging, independent groups, shared results and proofs, cancellation and backpressure.
- Try declared motion, closed forms, then solving only remaining unknowns before simulation. Check packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance and stable order.
- [Simplify](../../../../../.agents/skills/optimization/solving.md) inner calculations. Check algebra, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, shared factors and stopping at tolerance.
- [Bound approximation error](../../../../../.agents/skills/optimization/accuracy.md). Check direct extrema, adaptive subdivision, interpolation, polynomial and rational fits, least squares, minimax, fitted bounds, discontinuities and exact fallback.
- [Check final errors](../../../../../.agents/skills/optimization/spatial-error.md) once. Allow up to 0.5° rotation including twist, 0.5% of local extent for position and 0.5% of reference magnitude for size. Check explicit constraints, exact events, decisions and physical limits separately.
- [Reuse](../../../../../.agents/skills/optimization/reuse.md) shared primitives, indexes, tables and prepared readers. Name owners, keys, lifetimes, invalidation and release. Check incremental edits and undo. Require zero rebuilds of valid retained work and no global caches.
- [Count](../../../../../.agents/skills/optimization/measurement.md) cold selection and setup, first and repeated reads, edits, fallback and release. Include calls, distinct inputs, iterations, allocations, copies, peak and retained bytes, N versus 2N, memory layout, instancing and GPU costs.

[Prove savings](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) on identical inputs with independent expected results and ordered findings. Show zero work exclusive to skipped inputs and a demanded control that runs it. Give an input-derived bound and an unoptimized control that exceeds it.

Example entry for a mass query

`Demand | used | Mass aggregation ran 0 times for shape alone and once for total mass.`
