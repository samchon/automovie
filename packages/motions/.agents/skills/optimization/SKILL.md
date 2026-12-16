---
name: optimization
description: Eliminates unnecessary work in motion preparation and playback.
---

# Motion optimization

## Work backward from the outcome

Use what the screenplay fixes in advance. Set the decisive instant, contact frame and relative velocity. Work back to the actual entry state.

Read a known partner trajectory at the event. If both paths are free, solve one meeting for both. Maintain contact in the carrier's frame until release.

## Prepare by input

Apply functions in stages. Capture immutable results and return a function of the remaining inputs. Classify each field separately. A moving prop can have fixed dimensions and a fixed local grip.

Let the [compiler](../compiler/SKILL.md) see live dependencies. Share segment lookups only within their validity interval. Any time must be readable first.

## Solve only what remains

Establish supports before reaches. Prefer closed forms, restrict the feasible set and optimize only unresolved freedoms. Enlarge the solve only where constraints couple the parts.

Two links require `|a − b| ≤ d ≤ a + b` for reach distance `d`. Where the reach spheres intersect in a circle, use the projected pole if admissible. Otherwise resolve the bend on feasible arcs.

Fit keys at changes of constraint, independently of frame rate.

- Between stops with zero endpoint acceleration, minimum-jerk progress `10u³ − 15u⁴ + 6u⁵` peaks in speed at 1.875 times the mean.
- Use Hermite tangents for prescribed velocities. Separate incoming and outgoing rates at impact.
- For intermediate keys, estimate tangents with modified Akima and limit overshoot.

Bound polynomial joint coordinates and rates with Bernstein coefficients. Include rotation when bounding relative travel against clearance. Refine uncertain spans. Repair adjacent keys until both joins satisfy continuity and rate limits.

Simulate only a response that kinematics cannot express, over its active interval.
