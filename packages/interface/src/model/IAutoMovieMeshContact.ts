import type { IAutoMovieImplicitRegion } from "../geometry/surface/IAutoMovieImplicitRegion";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";

/**
 * Where a skinned mesh's regions meet one another under a pose, resolved by
 * implicit skinning's contact (Vaillant et al. 2013): each region's field
 * rides its carrier bone rigidly from rest, and per pose the vertices of a
 * listed pair move toward the crease where both fields meet. The projection
 * skips pairs whose skinned bounds are separated beyond both margins along
 * any axis of either carrier's transported rest frame.
 *
 * The move is applied as a sparse displacement of the rest positions,
 * carried back from the posed shift by the inverse of skinning's linear part
 * at each moved vertex, so the skinned result lands at the projected point.
 * Each query uses the current pose and expression weights.
 *
 * @todo Waits for the engine's one skin over joint identifiers, with
 *   correctives of any coordinate. Then that skin, or a query its generator
 *   registers, replaces this type.
 */
export interface IAutoMovieMeshContact {
  /** The regions' fields, fitted at rest. */
  regions: IAutoMovieImplicitRegion[];

  /** Each region's carrier bone, laid out as `regions`. */
  carriers: AutoMovieHumanoidBone[];

  /**
   * Each vertex's region, an index into `regions`, or -1 for none. A decoded
   * skin may carry an `Int8Array` view instead.
   */
  vertexRegions: number[] | Int8Array;

  /** The region pairs whose contact is resolved, as indices into `regions`. */
  pairs: [number, number][];

  /**
   * Each side's gap to the crease, metres, nonnegative.
   *
   * @minimum 0
   */
  clearance: number;
}
