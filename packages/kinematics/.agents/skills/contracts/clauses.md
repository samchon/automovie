# Kinematics contracts

## Ownership and demand

Compile all motions on all rigs through the same general [passes](../compiler/declarations.md#test-a-pass-for-generality), keeping actions in declarations and delegating physical laws to Physics and static queries to Geometry. Derive poses and timing from rig limits, masses, frames, priorities, contacts, attachments, paths and clocks. Trace demand before opening rigs or laying bases, solve only constraints the declared motion misses, and keep compilation stateless without ambient `globalThis` hooks or `@automovie/human` imports.

## Calculation, accuracy and efficiency

Cite the method or state the deterministic indexing, ordering, cutting, formatting or wiring rule. Derive keys, solver refinement and stopping conditions from motion and the effective [tolerance](../solving/tolerances.md), never from output frame rate or arbitrary body-size thresholds. Account for how geometry amplifies error and add no key, round or finding for a miss within tolerance.

Verify the final composed motion at drawn frames, checking clocks, active constraints, forward kinematics, balance and one-sided rates at knots, extrema and both sides of activation, impact and release. Distinguish success, nearest pose, proven conflict and undecided search, and report each drop, clip, clamp and unresolved part at the offending entry.

Name callback types and test methods and prepared readers through public services or staging on unrelated rigs or shapes across varied scales and orientations. Count spans, coupled groups, solver starts, pose evaluations and root isolations.

## Reuse and preparation

Use shared Geometry and Physics prepared queries directly and compile motion curves, indexes and schedules once per relevant dependency change before playback without mandating preparation avoidable by a closed form. Serve repeated, forward, reverse and random time reads by indexed segment lookup and evaluation alone, with zero preparation on the first playback read and no frame-level reconstruction, solution searches, solving, integrating, rediscovering held results, scene-key serialization or hidden global caches including `WeakMap`.

Recompute only affected spans and coupled groups after a target edit and match fresh poses and findings on revert, proving zero rebuilds on unchanged spans while preserving demanded preparation and findings. Keep retained reader entries bounded and release compilation intermediates when preparation completes.
