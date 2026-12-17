# Solve decisive poses

These rules govern the compiler's solving services.

Work backward from the intended outcome to the displayed entry. Set the event time, contact frame and relative velocity. Identify the axes left free. Establish supports before reaches. Reject infeasible keys against the actual geometry before building a path.

## Reduce the search

For links of lengths $a,b>0$, reject a target whose distance lies outside $[\,|a-b|,\ a+b\,]$. When the reach spheres intersect in a circle, try the projected pole first. If a limit or obstacle excludes it, restrict the bend to feasible arcs. Handle tangency and coincident centres separately.

## Decide feasibility

Derive the leading contact from the posed surfaces. For a flat support, project each candidate along the approach normal. For a curved grip, solve for tangency against the actual hand surface. A bounding sphere can rule out distant collisions but its radius does not locate the contact plane.

A limb's half width locates flat contact. To keep two limbs apart at any twist, space their axes by more than the sum of each limb's farthest reach from its axis.

Check the achieved pose after clamping joint ranges and after composing all writers. A solver can return usable joint angles for an unreachable goal. Measure residual translation and rotation in the contact frame, allowing only the freedoms the grip declares.

## Report a failure

Report the instant, the limiting constraint with its measured value and bound, and the feasible range you can establish.

Measure the refused path on its own. Label a nearer trial as rejected and report it separately.
