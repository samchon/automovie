# Solve decisive poses

Work backward from the intended outcome to the displayed entry. Set the event time, contact frame and relative velocity. Identify the axes left free. Establish supports before reaches. Reject infeasible keys against the actual geometry before building a path.

## Reduce the search

Start with closed forms. For two links of lengths a and b, test reach distance d against `|a − b| ≤ d ≤ a + b`. Where the reach spheres intersect in a circle, use the projected pole if admissible. Otherwise restrict the bend to arcs allowed by joint limits and clearance. Handle tangency and coincident centers separately.

Optimize only unresolved freedoms. Couple joints only where constraints connect them. Expand to the whole body only when those dependencies require it.

Prepare the fixed pose and collision shapes once across candidates. Update affected chains and project only the quantities tested. A sole height check can omit horizontal coordinates.

## Decide feasibility

Bound search and accept by measured residuals against the stated limits. Prune a candidate only when a bound excludes success or proves it cannot win under the tie rule. Compare with exhaustive small cases including ties.

Report the limiting constraint and the feasible range you can establish. Distinguish exhausted search from proven impossibility.
