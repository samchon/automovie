---
name: optimization
description: Eliminates unnecessary work in motion preparation and playback.
---

# Motion optimization

## Work backward from the outcome

Film gives us the future. Fix the decisive instant, the required pose and the relative velocity. Solve the approach from those constraints and the actual entry state.

For a shared contact, choose one feasible time and frame. Derive both paths from that meeting. Maintain contact in the moving surface's frame until release.

## Prepare by input

Use partial application to separate inputs by lifetime. Each stage captures immutable results and returns a function of the remaining inputs.

`compile(template) → bind(rig) → prepare(entry, target, timing) → sample(t)`

Split individual expressions the same way. Bind link lengths once. Prepare a fixed grip in the object's frame. At playback, apply only the changing transform.

Keep live observations explicit so the [compiler](../compiler/SKILL.md) can track them. A sample must give the same pose regardless of the previous seek.

## Solve only what remains

Prefer closed forms. For two links of lengths `a, b`, a target at distance `d` requires `|a − b| ≤ d ≤ a + b`. Where the reach spheres intersect in a circle, search only the arcs allowed by joint limits and clearance.

Fit decisive poses before building paths. Choose the curve by its boundary conditions.

- Between stops with zero endpoint acceleration, use minimum-jerk progress `10u³ − 15u⁴ + 6u⁵` for normalized time `u`. Its peak speed is `1.875` times the mean.
- For prescribed velocities, use Hermite tangents. At an impact, distinguish incoming and outgoing rates.
- For intermediate keys, estimate tangents with modified Akima and limit overshoot.

Bound polynomial positions and rates with Bernstein coefficients. An interval clears if maximum relative travel stays below the available clearance margin. Refine only uncertain intervals.

Simulate only an unavoidable stateful response over its active interval. [Verify the whole performance](../verification/SKILL.md) at unchanged quality.
