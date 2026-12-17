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

A fit may start from the previous key's admitted pose when both keys share a branch and contacts. Check the result against every constraint of its own key. If it fails a check, leaves the branch or stops at the edge of the range searched around that start, fit again from the key's own goal. Store the start with the prepared data, so read order cannot change the pose.

Prepare the fixed pose and collision shapes once across candidates. Update affected chains and project only the quantities tested. A sole height check can omit horizontal coordinates.

Once a shared frame is fixed, solve independent branches in that frame. Recombine them and check cross-branch constraints before accepting. If a constraint couples branches, solve the affected branches together.

## Decide feasibility

Derive the leading contact from the posed surfaces. For a flat support, project each candidate along the approach normal. For a curved grip, solve for tangency against the actual hand surface. A bounding sphere can rule out distant collisions but its radius does not locate the contact plane.

A limb's half width locates flat contact. To keep two limbs apart at any twist, space their axes by more than the sum of each limb's farthest reach from its axis.

Check the achieved pose after clamping joint ranges and after composing all writers. A solver can return usable joint angles for an unreachable goal. Measure residual translation and rotation in the contact frame, allowing only the freedoms the grip declares.

Bound search and accept by measured residuals against the stated limits. Prune a candidate only when a bound excludes success or proves it cannot win under the tie rule. Compare with exhaustive small cases including ties.

A bracket around a sign change can enclose a jump instead of a root. Accept only a trial whose own measured residual meets the tolerance.

## Report a failure

Report the instant, the limiting constraint with its measured value and bound, and the feasible range you can establish. Give an unsolved case an explicit status instead of the end of its searched range. Distinguish an exhausted search from proven impossibility.

Measure the refused path on its own. Label a nearer trial as rejected and report it separately.
