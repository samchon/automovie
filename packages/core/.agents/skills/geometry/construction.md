# Construction

## Units and frames

Give each representation one native unit and frame. A section chart can use millimetres along the station and radians around it while the model uses metres. Convert once at the publishing boundary and state the unit on every field that crosses it.

Evaluate a point or surface jet on the generating surface in its own chart. Check the chart domain and orientation before using the result. A sample of an untrimmed source says nothing about the surface after a later join, trim or port.

## Operators

Apply operators in authored order. Before a join, capture the state it can change, try the join, and restore that state if the join fails while keeping its diagnostics. A rejected branch must leave no vertex, seam or extreme behind, even after its indices are reused.

Treat a join as dependent on every face it can intersect, including faces published after the last time it ran. A list of faces it visited before can miss a new intersection.

Separate evaluation rules, sample positions, emitted indices, welds, smoothing groups and display splits. The same evaluation rules can produce different triangles after a limit, phase window or mirror changes. A changed shape with identical indices can still change every cotangent weight.

## Sampling

When dropping source samples, measure each omitted one against the chord that replaces it, at every station that shares the chord. Split at the worst sample and check both halves. An angular limit alone misses a shallow ridge. Include the chord that closes a periodic ring and keep every required feature line.

## Publication

Renumber only referenced points, in first-occurrence order. Keep raw row indices separate from published ordinals. Record provenance, such as source owner, chart coordinates and orientation, before compaction removes the rows it refers to. A position alone cannot recover the chart it came from.

Compute extrema and measures over the published rows only. A culled row can hold a stale extreme.
