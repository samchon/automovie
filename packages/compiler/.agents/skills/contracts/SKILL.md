---
name: contracts
description: Defines evidence statements for API composition and engine operations.
---

Compiler answers only the [API composition clause](clauses.md). Registration, scheduling, sessions and storage belong to [orchestration](../mission/SKILL.md#ownership-and-exclusions).

## Statements

For each operation selected by `evidence.config.ts`, trace public calls through aliases, helpers, registrations, callbacks and fallbacks. Report uncovered entries. Cite implementation paths, public unit cases and observed results.

Answer each selected H2 once by path and anchor. Use a JSDoc `@evidence` tag or, for `evidenceFiles`, a `## @evidence` section under a file-qualified H1 in `predicate/`. Never copy answers, add exclusions or change discovery to pass.

Write without waiting for fixes or tests. For a defect or missing proof, immediately record the counterexample or gap, cause, owner and repair. End with `(satisfied: false)` or `- satisfied: false`.

Use `(satisfied: true)` or `- satisfied: true` only after verifying the implementation and all applicable controls. Cite the implementation commit and its passing full relevant unit run separately from later statement edits. Recheck affected callers after edits and inspect every `pnpm evidence` page with `--page`.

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
