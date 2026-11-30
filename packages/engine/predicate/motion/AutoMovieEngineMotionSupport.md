# src/motion/AutoMovieEngineMotionSupport.ts#AutoMovieEngineMotionSupport.masses

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states that each declared centre of mass is carried by its link's world frame, that a massless body is skipped exactly and why such bodies exist, and that a body with mass but no declared centre is refused because a guessed centre would move the support margin silently; it names the result's order and the refusal.

## @evidence contracts/development/implementation.md#principled-implementation

Each body's centre is mapped by its link's sampled world transform through the shared spatial frame, so masses follow the posed entity exactly. A zero mass contributes nothing to any mass-weighted mean and is skipped whatever its centre; a positive mass with `centerOfMass: null` is refused at the first such body instead of defaulting to the link origin, so a missing declaration surfaces as a reason rather than a silently wrong margin.

## @evidence contracts/development/implementation.md#efficient-algorithms

One pass over the bodies, one frame read and one point transform each; the result holds only the bodies with mass.

# src/motion/AutoMovieEngineMotionSupport.ts#AutoMovieEngineMotionSupport.centre

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the total mass and its centre as the mass-weighted mean, and the refusal for no mass.

## @evidence contracts/development/implementation.md#principled-implementation

The centre is the first moment over the total mass, the definition of a centre of mass for point masses. A total that is not positive has no centre and is refused rather than divided.

## @evidence contracts/development/implementation.md#efficient-algorithms

One pass accumulates the mass and its three moments; the division is done once.

# src/motion/AutoMovieEngineMotionSupport.ts#AutoMovieEngineMotionSupport.polygon

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states that the polygon is the convex hull of the contacts' plan positions, its vertex order in the coordinate plane and seen from above, which collinear points are dropped, the degenerate one- and two-contact results, and that vertices are fresh copies with their heights.

## @evidence contracts/development/implementation.md#principled-implementation

The support polygon of a statically stable stance is the convex hull of its ground contacts (McGhee and Frank 1968). The hull is the engine's planar hull owner on the `x` and `z` coordinates, so every caller shares one hull construction and one vertex order; vertices are copied so a caller cannot alter the contacts through them.

## @evidence contracts/development/implementation.md#efficient-algorithms

One planar hull, `O(n log n)` in the number of contacts, and one copy per vertex.

# src/motion/AutoMovieEngineMotionSupport.ts#AutoMovieEngineMotionSupport.margin

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc defines the static stability margin with its source and sign, how it is measured inside and outside a convex polygon, the degenerate polygons with no inside, the empty polygon's `-Infinity`, the expected vertex order and that the point's height is ignored.

## @evidence contracts/development/implementation.md#principled-implementation

The margin is McGhee and Frank's static stability margin: the plan distance from the point to the support boundary. Inside a convex polygon that distance is the least signed distance to the edges' lines, with the sign taken from the polygon's signed area so either vertex order reads the same; outside it is the least distance to the edge segments, each found by clamping the projection to the segment. A polygon of zero area has no inside, so its margin is minus the distance to it, 0 on it, and an empty polygon supports nothing.

## @evidence contracts/development/implementation.md#efficient-algorithms

One pass computes the signed area and one more pass reads every edge once for both distances, linear in the number of vertices with no allocation.
