# Kinematics contracts

## Ownership and demand

Name the general capability. Trace how the same implementation handles unrelated motions and rigs.

Keep motion-specific behavior in declarations. Reject code tailored to a motion, action, character or rig, including in helpers and fallbacks.

Trace each calculation to its [owner](../mission/SKILL.md) and the caller's inputs. Justify each solve by an unmet constraint.

## Calculation, accuracy and efficiency

List each [optimization](../../../../../.agents/skills/optimization/SKILL.md) separately in the evidence statement. Use the same title followed by a colon and your answer.

State whether you reviewed it and whether you applied it. Justify both decisions, including skipped review, rejection or inapplicability.

Cite the production paths and symbols that establish each conclusion. Derive work counts and error bounds from the inputs, control flow and mathematical laws.

Identify unresolved paths and explain why they remain open.

- [ ] Demand: Show zero work for a skipped calculation and a positive count when required.
- [ ] Direct calculation: Identify work avoided by declarations or closed forms.
- [ ] Solving: Name the remaining unknowns. Establish zero simulation starts for motion, including failure paths.
- [ ] Decomposition: Use dependencies to justify which calculations are coupled or separate.
- [ ] Bounds: Give pruning and stopping bounds.
- [ ] Simplification: Count savings from simpler formulas or representations.
- [ ] Approximation: Bound interpolation or fitting error conservatively. Verify direct evaluation or an explicit finding for undecided cases or inputs outside the fit.

## Reuse and preparation

Show how callers, helpers and fallbacks use the results returned by the owner's algorithms and primitives. Reject duplicate calculations.

Trace each required path to its single build in `prepare()` before playback. Follow `time(t)` directly to that path and establish why no read, including the first, prepares, rebuilds or solves.

Trace invalidation through edits and undo. Show why unaffected spans and coupled groups never rebuild and why results and ordered findings agree with a fresh compilation.

Reject global caches. Never let cache hits hide repeated preparation.
