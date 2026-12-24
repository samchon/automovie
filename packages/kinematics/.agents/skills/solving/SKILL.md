---
name: solving
description: Solves poses, fits paths and retargets clips inside the motion compiler's services.
---

# Motion solving

Accept targets, limits and balance under the [pose tolerances](tolerances.md).

## Solve decisive poses

A film fixes its targets, contacts and clocks before playback. Solve each event first, supports before reaches, then work backward from it to the displayed entry. Check each key against the actual geometry before building a path, and replace an infeasible key by the nearest feasible one.

- Resolve contacts against the displayed pose, after the carrier and local movement. Derive the contact from the posed surfaces. The radius of a bounding sphere does not locate a contact plane.
- Solve a two-link reach with geometry's [chain solver](../../../../geometry/.agents/skills/geometry/chains.md).
- Capture the relative transform of a rigid grasp at contact and carry it until release. A pause on a moving platform keeps the pose in the platform's frame.
- Read a known partner at the event, and solve one meeting frame and time when both paths are free. Apply only declared or sourced correction shares, none to a fixed role.
- Take the response of a moving surface from the physics [contact service](../../../../physics/.agents/skills/dynamics/contact.md#respond-to-a-moving-surface), and a simulated one from its [simulation service](../../../../physics/.agents/skills/dynamics/simulation.md) with all coupled participants.

Play the nearest pose, measure what it misses on the played path and report it as a [finding](../../../../interface/.agents/skills/findings/SKILL.md#corrections).

## Fit and verify a path

Place keys at changes of support, direction or constraint, and add a waypoint only when a span cannot clear an obstacle. Separate incoming and outgoing rates at impact.

Check clearance and contact over each [interval](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval), including premature contact on the approach. Split where a collider appears, disappears or changes shape, because an incoming sweep certifies only the shapes it followed. After inserting a key, recheck every span whose coefficients changed.

## Retarget a clip

Refit a clip to the target proportions and joint limits. To infer a planted interval, check both height and speed relative to the support, because a sliding contact can stay at the height of its support.
