---
name: solving
description: Solves poses and fits paths and clips inside the motion compiler's services.
---

# Motion solving

To decide when a target, a joint limit or balance is met, read [Pose tolerances](tolerances.md).

## Poses

- Keep the base motion. Solve only the instants and joints where it misses the declaration. Start at the event, resolve supports before reaches and work backward to the displayed entry. Replace infeasible keys with the nearest feasible ones before building a path.
- Choose closed forms, analytic derivatives, recurrences and certified bounds before nested root searches or iterative descents, and put joint and contact limits inside the solve rather than clamping afterwards.
- Derive a contact from the posed surfaces, never from a bounding sphere.
- Carry the relative transform of a rigid grasp from contact until release. A pause on a moving platform keeps the pose in the platform's frame.
- Read a known partner at the event, and solve one meeting frame and time when both paths are free. Apply only declared or sourced correction shares, none to a fixed role.
- Take a simulated response from the physics [simulation](../../../../physics/.agents/skills/dynamics/SKILL.md#simulation) with all coupled participants only when no declared curve, cycle, base motion or kinematic solve can express it.

## Paths

- Add a waypoint only when a span cannot clear an obstacle. Separate incoming and outgoing rates at impact.
- Delegate shape, clearance and contact probes to `@automovie/physics` and `@automovie/geometry`.
- Check every declared clearance and contact on the [drawn frames](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval), including premature contact on approach. Split a span only where certified bounds remain undecided. Bound grazing bisection per pair.
- Check a collider that appears or changes shape at its first instant, also against a pose at rest.
- Infer planted intervals in fitted clips from both height and speed relative to the support. Sliding contact can maintain the same height.
