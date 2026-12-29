# Kinematics contracts

## Ownership and demand

Compile all motions on all rigs through the same general [passes](../compiler/declarations.md#test-a-pass-for-generality), keeping actions in declarations and delegating physical laws to Physics and static queries to Geometry. Derive poses and timing from rig limits, masses, frames, priorities, contacts, attachments, paths and clocks. Trace demand before opening rigs or laying bases, solve only constraints the declared motion misses, and keep compilation stateless without ambient `globalThis` hooks or `@automovie/human` imports.

## Calculation, accuracy and efficiency

Cite the method or state the deterministic indexing, ordering, cutting, formatting or wiring rule. Derive keys, solver refinement and stopping conditions from motion and the effective [tolerance](../solving/tolerances.md), never from output frame rate or arbitrary body-size thresholds. Account for how geometry amplifies error and add no key, round or finding for a miss within tolerance.

Verify the final composed motion at drawn frames, checking clocks, active constraints, forward kinematics, balance and one-sided rates at knots, extrema and both sides of activation, impact and release. Distinguish success, nearest pose, proven conflict and undecided search, and report each drop, clip, clamp and unresolved part at the offending entry.

Name callback types and test methods and prepared readers through public services or staging on unrelated rigs or shapes across varied scales and orientations. Skip unchanged spans across edits and reverts; repeated, reverse and random prepared reads must reuse preparation without searching, solving or integrating.
