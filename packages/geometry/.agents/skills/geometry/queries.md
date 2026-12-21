# Queries

## Prepare once

Prepare bounds, matrices and extreme-vertex tables in a registered geometry query when requested. A query can rotate the search direction into the object's frame without rotating all vertices. Record the inputs of each table with its compiler query. Hold it only where [Store a result](../../../../../.agents/skills/optimization/reuse.md#decide) allows a store.

For repeated queries against a deforming mesh, bind its connectivity and hierarchy once and refit only coordinates and bounds for each new snapshot of the same topology. Keep the original triangle ordinals so a witness still names its source face.

## Screen, then decide

Reject distant pairs with a bounding sphere or box, then run the exact test, such as GJK for separation and EPA for penetration.

Reuse a candidate set only while its widened bounds contain every current collider and its membership is unchanged. Test current bounds again before deciding each pair. Two colliders can separate inside overlapping widened boxes.

## Return a verdict

Return signed separation with a witness point on each surface. The compiler uses the witnesses to place the contact frame. Distinguish collision with a witness, certified clearance and an undecided pair.

Report clearance from GJK or EPA only when a support plane separates the pair. After a degenerate simplex or an exhausted search, retry from another direction, then report the pair undecided.
