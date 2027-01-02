# Kinematics contracts

## Ownership and demand

Name the general animation capability and trace how the same implementation compiles timed curves, named cues, spatial targets, analytic IK, phase poses (`phasePose` and `Posture.phase`) and relative-frame attachments or releases for unrelated motions and rigs.

Keep motion-specific behavior in declarations. Reject code tailored to an action name, motion, model name, character, body part or rig, including in helpers and fallbacks.

Trace each calculation to its [owner](../mission/SKILL.md) and the caller's inputs under a single owner per shared algorithm. Keep shipped implementation imports limited to the public roots of `@automovie/geometry` and `@automovie/physics` alongside `@automovie/interface`, with host callbacks injected by Compiler.

Exclude gravity, mass, volume, inertia, center of mass, equilibrium, automatic collision response and dynamics simulation from compilation, preparation, playback, verification and failure paths. Delegate standalone clearance measurements to Physics only when explicitly requested, keep explicit `influence` and `release` separated from core curve and target animation, and justify each pose solve solely by an unmet geometric target or joint limit.

## Calculation, accuracy and efficiency

List each [optimization](../../../../../.agents/skills/optimization/SKILL.md) separately in the evidence statement. Use the same title followed by a colon and your answer.

State whether you reviewed it and whether you applied it. Justify both decisions, including skipped review, rejection or inapplicability.

Cite the production paths and symbols that establish each conclusion. Derive work counts and error bounds from the inputs, control flow and mathematical laws.

Identify unresolved paths and explain why they remain open.

- [ ] Demand: Show zero work for skipped bodies, channels, spans and excluded physics calculations, including zero mass, gravity, volume, equilibrium or unrequested collision work, and a positive count only when required.
- [ ] Direct calculation: Identify work resolved directly by authored timed curves, phase-pose recipes, relative-frame attachment transforms and closed-form analytic IK before any iterative solve.
- [ ] Solving: Name the remaining free coordinates and unmet target or joint-limit constraints. Establish zero dynamics simulation starts, zero physics fallbacks and zero weighing on every animation path, including unsupported targets and failure paths.
- [ ] Decomposition: Use channel, anchor and clock dependencies to justify which bodies, spans and attachment intervals are coupled or compiled independently.
- [ ] Bounds: Give pruning, joint-limit and stopping bounds tied to the declared tolerance, reporting conflicts or exhausted budgets explicitly without relaxing tolerances.
- [ ] Simplification: Count savings from simpler curve representations, analytic chain reductions or shared intermediate frames.
- [ ] Approximation: Bound interpolation or fitting error conservatively between keys and across cuts. Verify direct evaluation or an explicit finding for undecided cases or inputs outside the fit.

## Reuse and preparation

Show how callers, helpers and fallbacks reuse results from the owning algorithm and primitives. Reject duplicate calculations.

Trace each required curve, phase recipe and attachment interval to its single build in `prepare()` before playback. Follow `time(t)` directly to that prepared representation and establish that forward playback, reverse playback and arbitrary seeks across cuts and holds agree without frame-by-frame simulation or history accumulation, and that no read, including the first, prepares, rebuilds or solves.

Trace invalidation through edits and undo. Show why unaffected spans and coupled groups never rebuild and why results and ordered findings agree with a fresh compilation.

Keep Kinematics stateless across requests. Reject global and hidden caches, and never let cache hits conceal repeated preparation.
