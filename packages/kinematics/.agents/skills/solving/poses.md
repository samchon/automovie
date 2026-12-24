# Solve decisive poses

A film fixes its targets, contacts and clocks before playback. Solve each event first, then work backward from it to the displayed entry.

1. Set the event time, contact frame and relative velocity.
2. Identify the axes left free.
3. Establish supports before reaches.
4. Check each key against the actual geometry before building a path. Replace an infeasible key by the nearest feasible one and report the distance.

## Reduce the search

For a two-link reach, call geometry's [chain solver](../../../../geometry/.agents/skills/geometry/chains.md). When the reach spheres intersect in a circle, try the projected pole first. If a limit or obstacle excludes it, restrict the bend to feasible arcs.

## Solve in the displayed frame

Apply the carrier first, then local movement, then resolve contacts against the displayed pose. Compose matching frame directions through the entire parent chain. Include the velocity from parent rotation at each offset point.

For a rigid grasp, capture the relative transform at contact and carry it until release. On a moving platform, a pause keeps the arrived pose in the platform's frame.

## Meet a partner or a moving surface

Read a known partner trajectory at the event. If both paths are free, solve one meeting frame and time for both. Apply only declared or sourced correction shares. Give a fixed role zero correction. Check translation and rotation separately. Report any residual the movable roles cannot absorb within their limits.

Request a moving impact surface's response from the physics contact service under [moving surfaces](../../../../physics/.agents/skills/dynamics/contact.md#respond-to-a-moving-surface).

## Decide feasibility

Derive the leading contact from the posed surfaces. For a flat support, project each candidate along the approach normal. For a curved grip, solve for tangency against the posed gripping surface. A bounding sphere can rule out distant collisions but its radius does not locate the contact plane.

To keep two segments apart at any twist, space their axes by more than the sum of each segment's farthest reach from its axis.

Check the passage of a segment through a garment against the opening at its current closure state.

Measure residual translation and rotation in the contact frame, allowing only the freedoms the grip declares.

## Report a miss

Play the nearest pose, measure what it misses on the played path and report it as a [finding](../../../../interface/.agents/skills/findings/SKILL.md#corrections).
