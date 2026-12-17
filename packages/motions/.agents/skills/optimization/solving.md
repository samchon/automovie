# Solve decisive poses

Work backward from the intended outcome to the displayed entry. Set the event time, contact frame and relative velocity. Identify the axes left free. Establish supports before reaches. Reject infeasible keys against the actual geometry before building a path.

## Reduce the search

Run the existing reach calculation on the same entry, endpoint and constraints before adding a search. If a special case bypasses it, compare the admitted poses and residuals with that calculation restored. Keep a new search only for freedoms the existing solution leaves unresolved.

Start with closed forms. For links of lengths $a,b>0$ and target distance $d$, reject a target outside this interval.

```math
|a-b| \le d \le a+b
```

When the reach spheres intersect in a circle, try the projected pole first. If a limit or obstacle excludes it, restrict the bend to feasible arcs. Handle tangency and coincident centres separately.

Optimize only unresolved freedoms. Couple joints only where constraints connect them. Expand to the whole body only when those dependencies require it.

Prepare the fixed pose and collision shapes once across candidates. Update affected chains and project only the quantities tested. A sole height check can omit horizontal coordinates.

## Decide feasibility

Derive the leading contact from the posed surfaces. For a flat support, project each candidate along the approach normal. For a curved grip, solve for tangency against the actual hand surface. A bounding sphere can rule out distant collisions but its radius does not locate the contact plane.

Check the achieved pose after clamping joint ranges and after composing all writers. A solver can return usable joint angles for an unreachable goal. Measure residual translation and rotation in the contact frame, allowing only the freedoms the grip declares.

Bound search and accept by measured residuals against the stated limits. Prune a candidate only when a bound excludes success or proves it cannot win under the tie rule. Compare with exhaustive small cases including ties.

Report the limiting constraint and the feasible range you can establish. Distinguish exhausted search from proven impossibility.
