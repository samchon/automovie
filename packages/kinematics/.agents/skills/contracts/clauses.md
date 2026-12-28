# Kinematics contracts

## Ownership and demand

Compile all motions on all rigs through the same [passes](../compiler/declarations.md#test-a-pass-for-generality). Keep actions in declarations. Derive poses and timing from rig limits, masses, frames, priorities, contacts, attachments, paths and clocks. Delegate physical laws to Physics. Solve only constraints the declared motion misses.

## Calculation, accuracy and efficiency

Cite the method or state the deterministic indexing, ordering, cutting, formatting or wiring rule. Derive keys, solver refinement and stopping conditions from motion and the effective [tolerance](../solving/tolerances.md), never from the output frame rate or arbitrary body size thresholds. Account for how geometry amplifies error. A miss within tolerance adds no key, round or finding.

Verify the final motion at drawn frames. Check clocks, active constraints, forward kinematics, balance and one-sided rates at knots, extrema and both sides of activation, impact and release. Distinguish success, nearest pose, proven conflict and undecided search. Report each drop, clip, clamp and unresolved part at the offending entry.

Name callback types. Test methods and prepared readers through public services or staging on unrelated rigs or shapes. Vary scale and orientation. Count spans, groups and solves after one target edit. Repeated, reverse and random reads must reuse preparation without searching, solving or integrating.
