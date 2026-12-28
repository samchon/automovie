# Kinematics contracts

## Ownership and demand

Compile new motions on unrelated rigs through the same [general passes](../compiler/declarations.md#test-a-pass-for-generality). Keep action data in declarations. Derive poses and timing from rig limits, masses, frames, priorities, contacts, attachments, paths and clocks. Delegate physical laws to Physics.

Use only Geometry and Physics public roots for implementation dependencies. Import no Human, `three` or `node:` code. Retain no mutable cache or `WeakMap` across requests.

Replace subject-specific logic. Callers compose public APIs. Add algorithms and optimizations at their owner and update callers.

Trace demand through checks and findings. Prove zero unused work and exercise the required case. Justify escalation from formulas to solves to simulation. Count nested starts and group sizes before and after coupling.

## Calculation, accuracy and efficiency

Cite the computational method or state the deterministic rule for indexing, ordering, cutting, formatting or wiring. Derive keys, stops and checks from motion and the declared [tolerance](../solving/tolerances.md), independent of frame rate and body size. A miss within tolerance adds no key, round or finding.

Check clocks, active constraints, forward kinematics and balance at knots, extrema and both sides of activation, impact and release, including one-sided rates. Distinguish success, nearest pose, proven conflict and undecided search. Localize faults to the offending entry. Report every drop, clip, clamp and unresolved part.

Test public services or staging on unrelated rigs or shapes, varying scale and orientation. Count spans, groups and solves after one target edit. Require zero preparation, search, solving or integration on repeated, reversed and random reads.

Justify constants, tolerances and limits by source, unit, scale and outcome. Explain absent results.

Prove accuracy and [work bounds](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) together on the same path and inputs. Check results and ordered findings independently. Bound error including rounding by the requested or observable tolerance.

Compare [total work](../../../../../.agents/skills/optimization/work.md#method) including preparation and fallback. Show what simpler formulas or [approximations](../../../../../.agents/skills/optimization/accuracy.md#approximate) save or why they cost as much or miss tolerance. Test that ordinary inputs skip unnecessary precision.

Prepare once per distinct input, share across readers and recompute only affected spans. Compare edits with fresh results. Count evaluations, copies and storage at N and 2N.
