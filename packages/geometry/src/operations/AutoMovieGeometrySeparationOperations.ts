/**
 * How far the parts of people, props and floors are apart, or overlap.
 *
 * Procedure (moved from the geometry query skill): decide triangle area before
 * rotation or translation from original coordinates; recover under/overflowed
 * cross lengths on a common dyadic grid scaled by the largest magnitude; parity
 * along +X includes each edge's lower Y endpoint and excludes the upper one and
 * rejects non-straddling triangles from Y alone; compare orientation signs and
 * face side separately without multiplying determinants. Inclusive-radius search
 * compares exact squared distances with exact squared radii on bound overlap and
 * traverses in fixed order when the first witness is observable. Facing limits
 * include the limit and exclude zero-area triangles, bound the dot product
 * against the cosine limit times the normal length, and compare signs exactly
 * before squaring. Walks visit each eligible triangle once, compare corner
 * weights with a nearest search on that triangle, and decide distance and
 * feature membership before rounding weights. Cancellation recovers projected
 * coordinates from the original triangle and query before rounding each
 * coordinate once. Routes bound the score the queue compares including binary64
 * rounding, accept a direct route only if it wins every possible tie, and check
 * rims/holes separately from the strict interior. Separation keeps mesh
 * coordinates local, carries translation separately with low sum terms, keeps
 * original supports/axes/planes for large translations, computes relative
 * displacement on a common exact grid, constructs cylinders in the local frame
 * keeping rim excess radius in the bound, keeps half-space frame origin and
 * local height separate with dyadic-grid certification at sign/cutoff
 * boundaries, bounds placed-sphere signed gaps from both original placements and
 * rounds the gap once to nearest-even, uses negative inner radius for
 * containment, breaks ties by declared order only after exact equality, tests
 * centered and offset representations at strict cutoffs, writes witnesses only
 * on admission, rotates each sphere center independently and never derives the
 * second witness from the rounded first, tries direct projection for sphere vs
 * segment/hull at extreme scale, requires the displacement to define a
 * supporting plane for the whole core, uses signed convex separation directly
 * for single convex solids/open triangles, keeps looking for penetration after a
 * zero gap for compound surfaces, tries the deepest face's exit first for a
 * sphere cutting an open mesh and accepts only if it clears every face,
 * otherwise uses the iterative search, stages exit and witnesses until the
 * strict cutoff, reports solver refusal when no finite shift is representable,
 * and checks that rejection leaves the output unchanged. Capsule fitting uses
 * each vertex's projection and squared distance for both ends of a candidate
 * axis, skipping zero-length ends only when they already lose by volume and tie
 * order.
 *
 * @module
 */
export type { IPlacedCore } from "../internal/model-runtime/IPlacedCore";
export type { ISweepRoot } from "../internal/model-sweep/ISweepRoot";
export { compareSweepRoots } from "../internal/model-sweep/compareSweepRoots";
export { prepareBoxOverlaps } from "../internal/model-sweep/prepareBoxOverlaps";
export { sweepEnclosure } from "../internal/model-sweep/sweepEnclosure";
export { sweepFraction } from "../internal/model-sweep/sweepFraction";
export type { ISeparation } from "../internal/shape-separation/ISeparation";
export type { ISeparationCore } from "../internal/shape-separation/ISeparationCore";
export type { ISeparationGap } from "../internal/shape-separation/ISeparationGap";
export type { ISeparationHalfSpace } from "../internal/shape-separation/ISeparationHalfSpace";
export type { ISeparationSet } from "../internal/shape-separation/ISeparationSet";
export type { ISeparationWorkspace } from "../internal/shape-separation/ISeparationWorkspace";
export type { ISphereSeparationGrid } from "../internal/shape-separation/ISphereSeparationGrid";
export { assembleSeparationCore } from "../internal/shape-separation/assembleSeparationCore";
export { ballSeparation } from "../internal/shape-separation/ballSeparation";
export { boundSphereSeparation } from "../internal/shape-separation/boundSphereSeparation";
export { compareSeparationGaps } from "../internal/shape-separation/compareSeparationGaps";
export { compareSphereSeparations } from "../internal/shape-separation/compareSphereSeparations";
export { createSeparation } from "../internal/shape-separation/createSeparation";
export { createSeparationWorkspace } from "../internal/shape-separation/createSeparationWorkspace";
export { farthestCoreDistance } from "../internal/shape-separation/farthestCoreDistance";
export { prepareSeparationCore } from "../internal/shape-separation/prepareSeparationCore";
export { prepareSeparationHull } from "../internal/shape-separation/prepareSeparationHull";
export { prepareSeparationSet } from "../internal/shape-separation/prepareSeparationSet";
export { projectSphereCore } from "../internal/shape-separation/projectSphereCore";
export { rebaseSeparation } from "../internal/shape-separation/rebaseSeparation";
export { roundSeparationGrid } from "../internal/shape-separation/roundSeparationGrid";
export { separateCores } from "../internal/shape-separation/separateCores";
export { sphereSeparationGrid } from "../internal/shape-separation/sphereSeparationGrid";
