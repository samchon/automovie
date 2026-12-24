# Queries

## Prepare once

Prepare bounds, matrices and extreme-vertex tables in a registered geometry query when requested. A query can rotate the search direction into the object's frame without rotating all vertices.

For repeated queries against a deforming mesh, bind its connectivity and hierarchy once and refit only coordinates and bounds for each new snapshot of the same topology. Keep the original triangle ordinals so a witness still names its source face.

## Screen, then decide

Leave out distant pairs by a bounding sphere or box, then measure the separation to the tolerance of the consumer.

Reuse a candidate set only while its widened bounds contain every current collider and its membership is unchanged. Test current bounds again before deciding each pair. Two colliders can separate inside overlapping widened boxes.

## Return a verdict

Return signed separation with a witness point on each surface. Report clearance only when a support plane separates the pair. When a search does not converge, return the best separation it reached together with that fact.
