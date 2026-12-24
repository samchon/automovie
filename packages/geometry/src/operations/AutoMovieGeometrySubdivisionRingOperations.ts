import type { SubdivisionRingEigenbasisReader as internalSubdivisionRingEigenbasisReader } from "../internal/subdivision-ring/SubdivisionRingEigenbasisReader";
import { limitSubdivisionLevel as internalLimitSubdivisionLevel } from "../internal/subdivision-ring/limitSubdivisionLevel";
import { limitSubdivisionRing as internalLimitSubdivisionRing } from "../internal/subdivision-ring/limitSubdivisionRing";
import { limitSubdivisionRingCross as internalLimitSubdivisionRingCross } from "../internal/subdivision-ring/limitSubdivisionRingCross";
import { limitSubdivisionRingPoint as internalLimitSubdivisionRingPoint } from "../internal/subdivision-ring/limitSubdivisionRingPoint";
import { prepareSubdivisionRingEigenbasis as internalPrepareSubdivisionRingEigenbasis } from "../internal/subdivision-ring/prepareSubdivisionRingEigenbasis";
import { prepareSubdivisionRingStep as internalPrepareSubdivisionRingStep } from "../internal/subdivision-ring/prepareSubdivisionRingStep";
import { smoothLimit as internalSmoothLimit } from "../internal/subdivision-ring/smoothLimit";
import { stepSubdivisionRing as internalStepSubdivisionRing } from "../internal/subdivision-ring/stepSubdivisionRing";
import { subdivisionRingEigenbasis as internalSubdivisionRingEigenbasis } from "../internal/subdivision-ring/subdivisionRingEigenbasis";

/** Shared subdivision ring operations. */
export namespace AutoMovieGeometrySubdivisionRingOperations {
  export const limitSubdivisionRingCross = internalLimitSubdivisionRingCross;
  export const limitSubdivisionRingPoint = internalLimitSubdivisionRingPoint;
  export const prepareSubdivisionRingEigenbasis = internalPrepareSubdivisionRingEigenbasis;
  export const prepareSubdivisionRingStep = internalPrepareSubdivisionRingStep;
  export const smoothLimit = internalSmoothLimit;
  export type SubdivisionRingEigenbasisReader = internalSubdivisionRingEigenbasisReader;
  /**
   * Evaluate the limit position and face-varying limit normals of every vertex
   * of a level.
   *
   * A vertex's limit is the limit of its child, so the level's points are
   * refined once without building the next level's connectivity, and each
   * vertex reads its child's quad one-ring from them: its vertex point, the
   * edge points of its fan edges and the face points of its fan faces. That
   * ring is all quads even when the level has other polygons. While any ring
   * edge keeps a semi-sharp sharpness between 0 and 10, the ring is refined on
   * its own, so a crease that outlasts the requested level still rounds off in
   * the limit exactly as further refinement would; at most ten such steps are
   * needed. `limitSubdivisionRing` then applies the limit masks.
   *
   * Normals are numbered vertex by vertex, sector by sector in fan order, and
   * each corner names the normal of the sector its face belongs to.
   *
   * @param level The final level.
   * @returns Packed limit positions, packed unit normals, and each corner's
   *   normal index.
   */
  export const limitSubdivisionLevel = internalLimitSubdivisionLevel;

  /**
   * The limit position of a ring's vertex and one limit normal per sector of
   * faces between its infinitely sharp edges.
   *
   * Every edge must be smooth (0) or infinitely sharp (10);
   * `stepSubdivisionRing` spends any semi-sharp remainder first. A vertex with
   * no sharp edge is smooth: its limit is `(n^2 C + 4 sum E + sum D) / (n (n +
   * 5))` and its tangents are the cosine and sine masks with `A = 1 + cos(2 pi
   * / n) + cos(pi / n) sqrt(2 (9
   *
   * - Cos(2 pi / n)))`on the edges and`cos(2 pi i / n) + cos(2 pi (i + 1) / n)`on
   *   the diagonals (Halstead, Kass and DeRose 1993), giving one normal. A
   *   dart, with one sharp edge, has another subdivision matrix, so its limit
   *   and tangents come from that matrix's eigenvectors
   *   through`subdivisionRingEigenbasis`. An interior vertex of valence two has
   *   no tangent plane and is refused, as is any vanishing normal.
   *
   * With two sharp edges the vertex is on a crease, whose limit is the B-spline
   * point `(A + 4 C + B) / 6` of the crease neighbours. Each side's normal
   * crosses the crease tangent with a cross tangent into that side. For a side
   * of two faces this is the regular B-spline cross derivative, exact. A side
   * of three faces refines on its own as a boundary ring whose dominant tangent
   * eigenvalues, about 0.580 across and 0.5 along the crease, stand clear of
   * the next, 0.410, so its exact tangents come from
   * `subdivisionRingEigenbasis`. Other sides take OpenSubdiv's masks, Biermann,
   * Levin and Zorin's (2000) for four or more faces and the
   * vertex-to-mean-of-crease-neighbours mask for one face. Those are
   * approximations with no exact replacement: under the standard crease rules a
   * side of four faces has a tie for its second tangent eigenvalue and a wider
   * side has two dominant eigenvalues above the crease's 0.5, while a side of
   * one face has a degenerate parametrisation, so the limit surface has no
   * tangent plane containing the crease there.
   *
   * With three or more sharp edges the vertex is a corner and stays put; each
   * sector's normal crosses the tangents of its two bounding crease curves,
   * which leave the corner along their edges, oriented by the sector's own
   * winding. A corner sector whose two crease curves leave in one line has no
   * tangent plane the curves determine, and takes the winding-weighted normal
   * of its ring quads instead.
   *
   * @param ring A one-ring whose sharpness is only 0 or 10.
   * @param vertex Vertex index, for the diagnostic.
   * @returns The limit position, the unit normal of each sector, and each ring
   *   face's sector.
   */
  export const limitSubdivisionRing = internalLimitSubdivisionRing;

  /**
   * Refine the centre of an admitted quad one-ring and its neighbours.
   *
   * Centre, ordered edge neighbours and diagonal points retain their ring
   * layout. Each child diagonal averages the corresponding parent quad. The
   * edges and centre follow the Catmull-Clark sharpness rules, and the returned
   * edge sharpness values decay for the next step.
   */
  export const stepSubdivisionRing = internalStepSubdivisionRing;

  /**
   * Estimate the limit point and tangent span of an admitted stationary quad
   * ring.
   *
   * Use sharpness 0 or 10 so the subdivision rule stays fixed. Affine iteration
   * gives the limit point, and two iterated zero-sum masks yield tangent
   * vectors. The vectors span the tangent plane without a prescribed
   * orientation or magnitude.
   */
  export const subdivisionRingEigenbasis = internalSubdivisionRingEigenbasis;
}
