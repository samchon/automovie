/**
 * Shape-invariant surface address of a point on a realized Human skin.
 *
 * Weights, attachments and curve overlays bind to this coordinate rather than
 * to a vertex index, so retessellation and different body shapes evaluate the
 * same anatomical binding and seam duplicates share one binding.
 */
export interface IAutoMovieHumanMaterialCoordinate {
  /** Surface owner name, matching a lofted part or join blend owner. */
  owner: string;

  /**
   * Normalized station along the owner chain's rest length, dimensionless.
   *
   * @minimum 0
   * @maximum 1
   */
  station: number;

  /** Circumferential phase angle around the owner section, radians. */
  phase: number;
}
