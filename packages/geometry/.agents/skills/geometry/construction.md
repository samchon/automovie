# Construction

Keep the generating law as the source of truth. A mesh, a sampled ring or a hull is a derived view for one consumer and can lose the trim, orientation or exact position the law still holds. A sample of an untrimmed source proves nothing about the surface after a later join or trim.

- Give each representation one native unit and frame, and convert once at the publishing boundary.
- Apply operators in authored order. A rejected join leaves no vertex, seam or extreme behind. A join depends on every face it can intersect, including faces published after its last run.
- Where joined surfaces can run tangent or coincide, combine the solids by signed distance, because no intersection curve exists there to trace. Leave each operand unchanged beyond the blend radius, and take the vertices and normals of the mesh from the combined surface.
- Near a closed end, trace an intersection by the square root of the distance from that end, because the station chart is polar there.
- Measure each dropped sample against the chord that replaces it, because an angular limit alone misses a shallow ridge. Keep every required feature line.
- Match the runs of a seam by fraction of arc length between notches, never by equal curve parameters. For gathers, keep both flat lengths.
- Integrate mass over the occupied volume, excluding cavities and counting shared material once.
- Read the height of a face from the dimension that states it, because subtracting and adding a thickness can change its rounding.
- Record provenance, such as source owner, chart coordinates and orientation, before compaction removes the rows it refers to, and compute extrema over the published rows only.
