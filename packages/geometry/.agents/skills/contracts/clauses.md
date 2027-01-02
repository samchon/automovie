# Geometry contracts

## Ownership and demand

Trace each [Geometry operation](../mission/SKILL.md) to the caller's inputs and requested result. Identify the binary64 math, shape construction, model or space assembly, static query or headless record the caller needs.

Trace how the same implementation handles different valid inputs, including unrelated shapes and hierarchies where applicable. Derive thresholds and exceptions from geometric properties. Reject rules tailored to one caller, action, model, body part or mesh.

Keep static geometric constructions and measurements in Geometry under a single owner per shared algorithm, importing only `@automovie/interface` from workspace packages in shipped source. Leave motion compilation and playback to Kinematics and separately requested clearance measurements to Physics.

For animation and rig assembly, resolve only the requested shapes, joint frames, ranges, local coordinates and attachment sites. Require zero volume, mass or inertia calculations unless a standalone geometric property query explicitly requests them.

## Calculation, accuracy and efficiency

Give one list item per [optimization](../../../../../.agents/skills/optimization/SKILL.md) category below. Write the category title followed by a colon and your answer.

State whether you reviewed and applied each optimization. Explain both decisions, including skipped reviews, rejections and inapplicable cases.

Cite the production paths and symbols that establish each conclusion. Identify gaps and their causes.

Derive results, invariants and ordered findings from the implementation and compare them with the governing law. For each saving, derive the total work and error bounds of both methods on identical inputs at equal accuracy.

Give an input-derived work bound the optimized operation meets and the unoptimized method exceeds.

- [ ] Requested properties: Derive shape, joint-frame and site build counts from demand. Show zero work exclusive to a skipped property, including zero volume, mass or inertia calculation on animation and rig-assembly paths, and positive work for a required calculation unless a valid result is reused.
- [ ] Shape construction: Count evaluations and faces saved by simpler formulas or representations. Check the final shape against its generating law. Trace faces through joins and trims.
- [ ] Spatial queries: Justify pruning with outward-rounded bounds. Count node visits and primitive comparisons. Trace tie order and show why each witness lies on its surface.
- [ ] Coupling: Use dependencies to justify which direct calculations and solves to couple or separate. Identify unknowns left by stated dimensions and closed forms. Derive stopping bounds from output tolerance.
- [ ] Numerical decisions: Count exact predicates. Derive why certified signs agree with exact arithmetic near degeneracies.
- [ ] Approximation: Bound interpolation and fitting error at the consumer. Check fallback to the generating law outside the fit or when the bound leaves a decision open.

## Reuse and preparation

Trace assembled parts, surface footprints and other shared results from the owning operation through callers, helpers and fallbacks. Reject duplicate calculations.

Justify direct evaluation or preparation from the probe count and storage cost. For spatial, loft, winding and skin queries, count builds per required index or prepared query in each request. Require one build if new or invalidated and zero if retained and valid. Verify that the first and later probes reuse it without rebuilding.

Trace invalidation to the inputs each result reads. Show why edits and undo leave unaffected retained results intact and produce the same results and ordered findings as a fresh calculation.

Require zero geometry builds when only appearance changes and zero shape rebuilds when only an attachment label changes.

For coordinate changes alone, verify that writable mesh hierarchies refit in place and retain source triangle ordinals.

Keep Geometry stateless across requests. Reject global and hidden caches, including caches in `WeakMap` instances, on inputs or passed as arguments. Never let cache hits conceal repeated preparation or rebuilds.
