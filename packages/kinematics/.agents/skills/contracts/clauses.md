# Kinematics contracts

## Ownership and demand

Name the general capability. Demonstrate it on unrelated motions and rigs.

Keep motion-specific behavior in declarations. Reject code tailored to a motion, action, character or rig, including in helpers and fallbacks.

Trace each calculation to its [owner](../mission/SKILL.md) and the caller's inputs. Justify each solve by an unmet constraint.

## Calculation, accuracy and efficiency

List each [optimization](../../../../../.agents/skills/optimization/SKILL.md) separately in the evidence statement. Use the same title followed by a colon and your answer.

State whether you reviewed it and whether you applied it. Justify both decisions, including skipped review, rejection or inapplicability.

Cite each change and its evidence. Explain what remains unverified and why.

- [ ] Demand: Show zero work for a skipped calculation and a positive count when required.
- [ ] Direct calculation: Identify work avoided by declarations or closed forms.
- [ ] Solving: Name the remaining unknowns. Justify any simulation.
- [ ] Decomposition: Use dependencies to justify which calculations are coupled or separate.
- [ ] Bounds: Give pruning and stopping bounds.
- [ ] Simplification: Count savings from simpler formulas or representations.
- [ ] Approximation: Bound interpolation or fitting error conservatively. Verify fallback to the original law for undecided cases or inputs outside the fit.

## Reuse and preparation

Show how callers, helpers and fallbacks use the results returned by the owner's algorithms and primitives. Reject duplicate calculations.

Count one build per required path in `prepare()` before playback. Trace `time(t)` directly to that path. Verify zero preparations, rebuilds and solves from the first read.

After edits and undo, verify zero rebuilds of unaffected spans and coupled groups. Compare results and ordered findings with a fresh compilation.

Reject global caches. Never let cache hits hide repeated preparation.
