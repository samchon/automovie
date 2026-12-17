# Queries

Read the root `optimization` skill first.

## Prepare once

Build bounds, matrices and extreme-vertex tables at construction or preparation, so a query rotates no vertices. Attach an internal symbol to a public geometric object as non-enumerable, so structural equality and inspection ignore it.

For repeated queries against a deforming mesh, bind its connectivity and hierarchy once and refit only coordinates and bounds for each new snapshot of the same topology. Keep the original triangle ordinals so a witness still names its source face.

## Screen, then decide

Reject distant pairs with a bounding sphere or box, then run the exact test, such as GJK for separation and EPA for penetration.

Reuse a coarse result while a bound proves it unchanged. A broad phase collected with widened bounds yields exactly the pairs a fresh sweep would find, until a collider leaves its widened box.

## Return a verdict

Return signed separation with a witness point on each surface, so the caller can place a contact frame. Give a three-way verdict: a collision with its witness, a certified clearance, or an unresolved pair.

Report clearance from GJK or EPA only when a support plane separates the pair. After a degenerate simplex or an exhausted search, retry from another direction, then report the pair unresolved.
