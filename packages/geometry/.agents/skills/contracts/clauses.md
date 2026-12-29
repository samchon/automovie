# Geometry contracts

## Ownership and demand

Trace each [Geometry operation](../mission/SKILL.md) to the caller's inputs and requested result. Identify the binary64 math, shape construction, model or space assembly, static query or headless record the caller needs.

Show how the same operation serves different callers. For shapes and hierarchies, demonstrate it on unrelated inputs. Derive thresholds and exceptions from geometric properties. Reject rules tailored to one caller, model, body part or mesh.

Keep static measurements and support loads in Geometry. Leave motion compilation to Kinematics and continuous clearance, contact mechanics and simulation to Physics.

## Calculation, accuracy and efficiency

Give one list item per [optimization](../../../../../.agents/skills/optimization/SKILL.md) category below. Write the category title followed by a colon and your answer.

State whether you reviewed and applied each optimization. Explain both decisions, including skipped reviews, rejections and inapplicable cases. Cite the changes and supporting evidence. Identify gaps and their causes.

Compare results, invariants and ordered findings with an independent control on identical inputs. For each saving, compare total work and error bounds at equal accuracy on those inputs. Give an input-derived work bound the optimized operation meets and the unoptimized control exceeds.

- [ ] Requested properties: Count shape builds and mass aggregations. Require zero work exclusive to a skipped property. Show a positive count in a control that requires the calculation. Allow reuse of valid results.
- [ ] Shape construction: Count evaluations and faces saved by simpler formulas or representations. Check the final shape against its generating law. Trace faces through joins and trims.
- [ ] Spatial queries: Justify pruning with outward-rounded bounds. Count node visits and primitive tests. Check tie order and verify that each witness lies on its surface.
- [ ] Coupling: Use dependencies to justify which direct calculations and solves to couple or separate. Identify unknowns left by stated dimensions and closed forms. Derive stopping bounds from output tolerance.
- [ ] Numerical decisions: Count exact predicates. Check certified signs against independent exact results near degeneracies.
- [ ] Approximation: Bound interpolation and fitting error at the consumer. Check fallback to the generating law outside the fit or when the bound leaves a decision open.

## Reuse and preparation

Trace assembled parts, surface footprints and other shared results from the owning operation through callers, helpers and fallbacks. Reject duplicate calculations.

Justify direct evaluation or preparation from the probe count and storage cost. For spatial, loft, winding and skin queries, count builds per required index or prepared query in each request. Require one build if new or invalidated and zero if retained and valid. Verify that the first and later probes reuse it without rebuilding.

Trace invalidation to the inputs each result reads. After every edit and undo, verify zero rebuilds of unaffected retained results.

Require zero geometry builds when only appearance changes and zero rebuilds of mass-independent shapes when only mass changes.

For coordinate changes alone, verify that writable mesh hierarchies refit in place and retain source triangle ordinals. After each edit and undo, compare results and ordered findings with a fresh calculation.

Keep Geometry stateless across requests. Reject global and hidden caches, including caches in `WeakMap` instances, on inputs or passed as arguments. Never let cache hits conceal repeated preparation or rebuilds.
