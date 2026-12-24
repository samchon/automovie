# Construction

Keep the generating law as the source of truth. A mesh, sampled ring or hull is a view for one consumer, and loses the trim, orientation or exact position the law still holds.

- Give each representation one native unit and frame, and convert once at the publishing boundary.
- Apply operators in authored order. A rejected join leaves no vertex, seam or extreme behind. A join depends on every face it can intersect, including faces published after its last run.
- Combine solids that can run tangent or coincide by signed distance, because no intersection curve exists there to trace. Leave each operand unchanged beyond the blend radius, and take vertices and normals from the combined surface.
- Near a closed end, trace an intersection by the square root of the distance from that end, because the station chart is polar there.
- Measure each dropped sample against the chord that replaces it, because an angular limit alone misses a shallow ridge.
- Match the runs of a seam by fraction of arc length between notches, never by equal curve parameters. For gathers, keep both flat lengths.
- Read the height of a face from the dimension that states it, because subtracting and adding a thickness can change its rounding.
- Record provenance, such as source owner, chart coordinates and orientation, before compaction removes the rows it refers to, and compute extrema over the published rows only.

## Queries

- Measure separation to the tolerance of the consumer, with a witness point on each surface. Report clearance only when a support plane separates the pair.
- When a search does not converge, return the best separation it reached together with that fact.
- When only coordinates change, refit the hierarchy of a mesh and keep its original triangle ordinals, so that a witness still names its face.
