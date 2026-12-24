# Poses and paths

## Decisive poses

Solve each event first, supports before reaches, then work backward from it to the displayed entry. Check each key against the actual geometry before building a path, and replace an infeasible key by the nearest feasible one.

- Resolve contacts against the displayed pose, after the carrier and local movement. Derive the contact from the posed surfaces, never from a bounding sphere.
- Solve a two-link reach with geometry's [chain solver](../../../../geometry/.agents/skills/geometry/chains.md).
- Capture the relative transform of a rigid grasp at contact and carry it until release. A pause on a moving platform keeps the pose in the platform's frame.
- Read a known partner at the event, and solve one meeting frame and time when both paths are free. Apply only declared or sourced correction shares, none to a fixed role.
- When a partner moves, recompute the world transform before the joint fit, because the grip and its fit in the local frame can still hold.
- Take the response of a moving surface from the physics [contact service](../../../../physics/.agents/skills/dynamics/contact.md#respond-to-a-moving-surface), and a simulated one from its [simulation service](../../../../physics/.agents/skills/dynamics/simulation.md) with all coupled participants.

Accept targets, limits and balance under the [pose tolerances](tolerances.md). Measure what the nearest pose misses on the played path and report it as a [finding](../../../../interface/.agents/skills/findings/SKILL.md#corrections).

## Paths

- Place keys at changes of support, direction or constraint, and add a waypoint only when a span cannot clear an obstacle. Separate incoming and outgoing rates at impact.
- Check clearance and contact over each [interval](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval), including premature contact on the approach and attachments between the recorded states of a simulation.
- Split where a collider appears, disappears or changes shape, because an incoming sweep certifies only the shapes it followed. Check a new surface at its first instant, also against a pose at rest.
- After inserting a key, recheck every span whose coefficients changed, with position, velocity and acceleration at both joins.
- Refit a retargeted clip to the target's proportions and joint limits. To infer a planted interval, check both height and speed relative to the support, because a sliding contact can stay at the height of its support.
