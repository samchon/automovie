---
name: solving
description: Solves poses, fits paths and retargets clips inside the motion compiler's services.
---

# Motion solving

To decide when a target, a joint limit or balance is met, read [Pose tolerances](tolerances.md).

## Poses

- Solve each event first, supports before reaches, then work backward from it to the displayed entry. Replace an infeasible key by the nearest feasible one before building a path.
- Derive a contact from the posed surfaces, never from a bounding sphere.
- Carry the relative transform of a rigid grasp from contact until release. A pause on a moving platform keeps the pose in the platform's frame.
- Read a known partner at the event, and solve one meeting frame and time when both paths are free. Apply only declared or sourced correction shares, none to a fixed role.
- Take a simulated response from the physics [simulation](../../../../physics/.agents/skills/dynamics/SKILL.md#simulation) with all coupled participants.
- Measure what the nearest pose misses on the played path and report it as a [finding](../../../../interface/.agents/skills/findings/SKILL.md#corrections).

## Paths

- Add a waypoint only when a span cannot clear an obstacle. Separate incoming and outgoing rates at impact.
- Check clearance and contact over each [interval](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval), including premature contact on the approach and attachments between the recorded states of a simulation.
- Split where a collider appears, disappears or changes shape, because an incoming sweep certifies only the shapes it followed. Check a new surface at its first instant, also against a pose at rest.
- To infer a planted interval of a retargeted clip, check both height and speed relative to the support, because a sliding contact can stay at the height of its support.
