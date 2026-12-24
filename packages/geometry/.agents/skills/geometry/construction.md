# Construction

## Units and frames

Give each representation one native unit and frame. A section chart can use millimetres along the station and radians around it while the model uses metres. Convert once at the publishing boundary and state the unit on every field that crosses it.

Evaluate a point or surface jet on the generating surface in its own chart. Check the chart domain and orientation before using the result. A sample of an untrimmed source says nothing about the surface after a later join, trim or port.

## Curves

Precompute each section's or segment's coefficients and derivatives when preparing it. Invert a curve parameter, such as the parameter at a given arc length, by table lookup or an analytic step.

Place spline-net controls at their Greville abscissae, the averages of their knots.

Bound a fitted value's extrema between stations from the endpoints, stationary points and breaks, or enclose its range over each span under [check an interval](../../../../../.agents/skills/optimization/accuracy.md#check-an-interval).

## Operators

Apply operators in authored order. Before a join, capture the state it can change, try the join, and restore that state if the join fails while keeping its diagnostics. A rejected branch must leave no vertex, seam or extreme behind, even after its indices are reused.

Treat a join as dependent on every face it can intersect, including faces published after the last time it ran. A list of faces it visited before can miss a new intersection.

Where joined surfaces can run tangent or coincide, combine the solids by signed distance, because no intersection curve exists there to trace. Leave each operand's surface unchanged beyond the blend radius. Place the vertices of the contoured mesh on the combined surface and take their normals from it.

Near a closed end, carry a traced intersection in the root parameter, the square root of the distance from that end. The station chart is polar there, and a linear or quadratic predictor fails in it.

Separate evaluation rules, sample positions, emitted indices, welds, smoothing groups and display splits. The same evaluation rules can produce different triangles after a limit, phase window or mirror changes. A changed shape with identical indices can still change every cotangent weight.

## Seams

Orient each seam pair in sewing order. Split both stitch lines at corresponding notches. Integrate arc length along each curve between marks and compare the runs against the sewing tolerance. Refine the length bounds until they decide the comparison or lie closer together than that tolerance.

Match ordinary runs by fraction of arc length from each notch, inverting each arc-length function to locate the stitch. Equal curve parameters can give different distances.

For gathers, map each run monotonically onto the sewn length. Keep both flat lengths.

## Sampling

When dropping source samples, measure each omitted one against the chord that replaces it, at every station that shares the chord. Split at the worst sample and check both halves. An angular limit alone misses a shallow ridge. Include the chord that closes a periodic ring and keep every required feature line.

## Mass properties

Integrate density over the occupied volume, excluding cavities and counting shared material once. Integrate mass per area over a thin shell.

Find the centre by dividing the first mass moment by the positive mass, and derive inertia there from the second mass moments. For an assembly, rotate and shift each part's inertia tensor to a common frame and origin by the parallel-axis theorem before adding them.

Normalize a part's share of a fixed total mass over every contributing weight.

## Publication

Renumber only referenced points, in first-occurrence order. Keep raw row indices separate from published ordinals. Record provenance, such as source owner, chart coordinates and orientation, before compaction removes the rows it refers to. A position alone cannot recover the chart it came from.

Compute extrema and measures over the published rows only. A culled row can hold a stale extreme.

Read the height of a face that a dimension states from that dimension. Subtracting and adding the part's thickness can change rounding.
