# Solve decisive poses

These rules govern the compiler's solving services.

A film fixes its targets, contacts and clocks before playback. Solve each event first, then work backward from it to the displayed entry.

1. Set the event time, contact frame and relative velocity.
2. Identify the axes left free.
3. Establish supports before reaches.
4. Reject infeasible keys against the actual geometry before building a path.

## Reduce the search

For links of lengths $a,b>0$, reject a target whose distance lies outside $[\,|a-b|,\ a+b\,]$. When the reach spheres intersect in a circle, try the projected pole first. If a limit or obstacle excludes it, restrict the bend to feasible arcs. Handle tangency and coincident centres separately.

## Solve in the displayed frame

Apply the carrier first, then local movement, then resolve contacts against the displayed pose. Compose matching frame directions through the entire parent chain. Include the velocity from parent rotation at each offset point.

For a rigid grasp, capture the relative transform at contact and carry it until release. On a moving platform, a pause keeps the arrived pose in the platform's frame.

## Meet a partner or a moving surface

Read a known partner trajectory at the event. If both paths are free, solve one meeting frame and time for both. Apply only declared or sourced correction shares. Give a fixed role zero correction. Check translation and rotation separately. Reject any residual the movable roles cannot absorb within their limits.

For a moving impact surface, resolve the response relative to the surface velocity at the contact point, then add that velocity back. A speed bound alone cannot supply the velocity.

## Decide feasibility

Derive the leading contact from the posed surfaces. For a flat support, project each candidate along the approach normal. For a curved grip, solve for tangency against the actual hand surface. A bounding sphere can rule out distant collisions but its radius does not locate the contact plane.

A limb's half width locates flat contact. To keep two limbs apart at any twist, space their axes by more than the sum of each limb's farthest reach from its axis.

Check the limb passage through a garment against the opening at its current closure state.

Check the achieved pose after clamping joint ranges and after composing all writers. A solver can return usable joint angles for an unreachable goal. Measure residual translation and rotation in the contact frame, allowing only the freedoms the grip declares.

## Report a failure

Report the instant, the limiting constraint with its measured value and bound, and the feasible range you can establish.

Measure the refused path on its own. Label a nearer trial as rejected and report it separately.
