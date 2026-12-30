# Correct a pose

Keep the base motion and correct only unmet constraints.

1. Start at the event and resolve supports before reaches.
2. Work backward to the displayed entry pose.
3. Replace infeasible keys with the nearest feasible ones before [fitting the path](paths.md).

Apply joint and contact limits during the solve. Read joint ranges from Geometry at the current values of the other coordinates. Check the two swing coordinates of a ball joint against their shared boundary.

For a target beyond reach, extend the chain toward it. Move free joints outside the chain if they improve reach. Report the remaining distance.

## Preserve contacts

Derive contacts from posed surfaces, never from bounding spheres.

- Preserve the relative transform of a rigid grasp from contact until release.
- Keep a paused pose in its moving platform's frame.
- Read a known partner's pose at the event. When both paths are free, solve for a shared meeting frame and time.
- Split corrections only in proportions specified by the declaration or a cited source. Assign no correction to a fixed role.

For the [active staging demand](../compiler/reads.md), honor [required loose-part simulations](../../../../physics/.agents/skills/mission/solvers.md#choose-the-response) even on a prescribed carrier path. For other responses, use simulation only when declared motion and kinematic solving cannot express them. Include all coupled participants in the [Physics simulation](../mission/ownership.md).
