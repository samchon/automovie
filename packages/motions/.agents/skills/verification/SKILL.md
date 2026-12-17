---
name: verification
description: Checks displayed motion, compiler decisions and end-to-end cost.
---

# Verification

Judge the result through the final consumer. A valid local solve can fail after composition.

## Observe the action

- Reconstruct displayed contact points independently. Measure gap, slip and penetration in the support frame throughout contact. Translate angular errors into displacement at distant tips and attachments.
- At each change of ownership, compare the displayed transform with the governing frame on both sides of the change and between stored keys.
- Inspect approach, weight transfer, contact and recovery at speed and in detail. Check balance, joint limits, clearance and response timing.
- Interrupt while moving. Compare pose, rates, ownership and events immediately before, at and after the cut. A completed stop can hide lost velocity.
- Challenge each interval check with a path that is clear at both ends and the midpoint but collides between them. Then make its bound unavailable. The first case must report a collision and the second an unresolved interval.

[Replay the performance](replay.md) across revisions and seek orders.

## Measure the whole performance

[Compare plans and count work](plans.md) at the actual caller before choosing a fix. Eliminate unnecessary work before tuning arithmetic.

Trace compilation and playback through every requested actor. Compare single-core preparation with the take budget.

Measure the first read and sustained sampling separately. Time all visible actors against the frame time left after rendering and other consumers.

Interleave cold and repeated comparisons at equal quality, load and tolerances. Report latency, variability, operation counts and memory for successes, refusals and timeouts separately.

Limit each claim to the measured workload. A cheaper operation establishes only a local saving.
