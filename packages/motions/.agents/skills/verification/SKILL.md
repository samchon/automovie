---
name: verification
description: Checks displayed motion, compiler decisions and end-to-end cost.
---

# Verification

Judge the result through the final consumer. A valid local solve can fail after composition.

## Observe the action

- Reconstruct displayed contact points independently. Measure gap, slip and penetration in the support frame throughout contact. Translate angular errors into displacement at distant tips and attachments.
- Inspect approach, weight transfer, contact and recovery at speed and in detail. Check balance, joint limits, clearance and response timing.
- Interrupt while moving. Compare pose, rates, ownership and events immediately before, at and after the cut. A completed stop can hide lost velocity.

[Replay the performance](replay.md) across revisions and seek orders.

## Measure the whole performance

[Compare plans and count work](plans.md) at the actual caller before choosing a fix. Eliminate unnecessary work before tuning arithmetic.

Follow the script through compilation to every requested actor and consumer. Separate startup, compilation, single-core preparation, first read and sustained sampling. Compare preparation with the take budget. Measure all visible actors together against the frame time left after rendering and other consumers.

Interleave cold and repeated comparisons under matched inputs, quality, cache state and load. Keep tolerances fixed. Report latency and variability, work counts, retained and peak memory separately for successes, refusals and timeouts. A cheaper operation establishes only a local saving. State which scales and outcomes remain unverified.
