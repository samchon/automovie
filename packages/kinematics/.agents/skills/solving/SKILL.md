---
name: solving
description: Solves poses and fits paths and clips inside the motion compiler's services.
---

# Motion solving

To decide when a target, a joint limit or balance is met, read [Pose tolerances](tolerances.md).

## Poses

- Keep the base motion, and solve only the instants and joints where it misses the declaration: the event first, supports before reaches, then backward to the displayed entry. Replace an infeasible key by the nearest feasible one before building a path.
- Derive a contact from the posed surfaces, never from a bounding sphere.
- Carry the relative transform of a rigid grasp from contact until release. A pause on a moving platform keeps the pose in the platform's frame.
- Read a known partner at the event, and solve one meeting frame and time when both paths are free. Apply only declared or sourced correction shares, none to a fixed role.
- Take a simulated response from the physics [simulation](../../../../physics/.agents/skills/dynamics/SKILL.md#simulation) with all coupled participants.

## Paths

- Add a waypoint only when a span cannot clear an obstacle. Separate incoming and outgoing rates at impact.
- Delegate shape, clearance and contact probes to `@automovie/physics` and `@automovie/geometry`, check each declared clearance and contact on the [drawn frames](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval) including premature approach contact, split a span only where certified bounds remain undecided, and bound per-pair grazing bisection.
- Check a collider that appears or changes shape at its first instant, also against a pose at rest.
- To infer a planted interval of a fitted clip, check both height and speed relative to the support, because a sliding contact can stay at the height of its support.
