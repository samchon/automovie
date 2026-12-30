# Prepare spatial queries

Compare direct evaluation with preparation using the number of probes and the cost of building and storing the query. Share each prepared spatial, loft, winding or skin query across probes in the request while its dependencies remain unchanged.

When only coordinates change, refit each writable mesh hierarchy in place. Keep original triangle ordinals so witnesses still identify their source faces.

[Prune candidates](../../../../../.agents/skills/optimization/solving.md#search) only when an outward-rounded bound excludes them from the result, including ties. Resolve ties in [declared order](../../../../../.agents/skills/optimization/work.md#order).

## Triangle tests

Decide whether a triangle has area before rotation or translation. [Certify orientation signs](../numerics/signs.md) from the original coordinates. Accept a nonzero determinant in any coordinate projection as proof of area. If the cross product's length underflows or overflows, recover its components on a common dyadic grid and scale by the largest magnitude before normalization.

For parity along positive X, include each edge's lower Y endpoint and exclude its upper one. Reject a triangle that cannot straddle the ray after reading just the three Y coordinates. Compare the signs of the projected orientation and the side of the face separately, without multiplying determinants.

## Surface search

For an inclusive radius, compare the exact squared distance with the exact squared radius when bounds overlap. If the first acceptable witness is observable, traverse in fixed order without trying the previous query's winner first.

When a facing limit applies, include triangles at the limit and exclude zero-area triangles. Bound the dot product against the cosine limit times the face normal's length. When bounds overlap, compare signs before squaring and resolve the comparison exactly from the input coordinates.

For a walk within a radius, visit each eligible triangle once, including at the boundary. Stop immediately when the visitor declines another result. Compare the corner weights for each visit with a nearest search on that triangle, especially on shared edges. Decide distance and feature membership before rounding the weights.

When cancellation can move the projected point, recover its coordinates directly from the original triangle and query before rounding each coordinate once. Never reconstruct it from rounded corner weights in that case. Use the same projection for packed triangle queries and check the point and distance independently.

## Routes

For a route, bound the score the queue actually compares, including binary64 rounding. Accept a direct route before testing alternatives only if it also wins every possible tie. Check points on rims and in holes separately from the strict interior.

## Separation

Measure separation to the consumer's tolerance. Return a witness point on each surface.

Keep mesh coordinates local for connectivity, tree construction and starting points. Carry the translation separately, including the low terms of a sum. Enclose the result conservatively in the link frame for wrapping and broadphase queries.

When large translations obscure local features, keep the original support points, axes and planes. Rotate directions without translating them. Compute the relative displacement on a common exact grid before rounding it for the convex search. Restore each witness independently.

For a cylinder, construct the axis and the enclosing rim in the local frame before translating them. Keep the rim's excess radius in the error bound. Check both the end and the rim after a common translation large enough to obscure the radius.

For a half-space, keep the plane frame's origin and local height separate. Subtract the two frame origins before applying the normal. When rounding could change the sign or cutoff decision, evaluate the difference and finite cutoff on a common dyadic grid. Certify the comparison for the already rotated normal and computed support. Keep the solver's tolerances for the rotation and support calculation.

For placed spheres, bound the signed gap from both original translations, rotations, local centers and radii. For a distance query, produce both bounds and the reported gap together. Subtract both radii from the unrounded center distance and round the gap once to nearest with ties to even.

Use a negative inner radius for containment. When candidate bounds overlap and the reported gaps round alike, compare the exact signed gaps from the original placements. Check signs before each squaring. Break ties by declared order only after proving equality.

When vertices are offsets from a local origin, include that origin before transforming the center. Test equivalent centered and offset representations. At a strict cutoff, distinguish equality from an admitted gap that rounds to the cutoff. Write witnesses only on admission. Check that rejection leaves existing points untouched.

For each sphere, rotate its local center, add its translation and apply its signed radial offset before rounding the witness coordinates. Never derive the second witness from the rounded first witness and gap. Check a gap that overflows while both witnesses remain finite.

For a sphere against a segment or convex hull, try direct projection before rejecting by rounded supports when the scale is extreme or frame error reaches the smaller body's tolerance. Resolve uncertain exterior projections by comparing exact squared distances to the boundary features. Require the displacement to define a supporting plane for the entire core. If it vanishes or fails that check, use the penetration search. Keep the solver's tolerances for general penetration and other shapes. Verify both witness points with the operands in either order.

When each operand is a single convex solid or a single open triangle, use signed convex separation directly, including at tangency.

For compound surfaces, keep looking for penetration after a zero gap. Remove a common translation where subtraction is exact so small trial shifts survive. For a sphere cutting an open mesh, try the deepest face's exit first. Accept that shift only if it clears every face. Otherwise use the iterative search with its original tolerance.

Stage the exit and witnesses until they pass the strict cutoff. If no finite separating shift can be represented, report a solver refusal. Check that rejecting a penetration or a tangent pair leaves the entire output unchanged.

When fitting an enclosing capsule, use each vertex's projection and squared distance for both ends of the same candidate axis. Skip the ends only if the capsule at zero length already loses by volume and tie order.
