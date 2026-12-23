import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";

/**
 * Authored humanoid bone assignments aligned with sweep spine points and
 * stations.
 *
 * @todo Waits for the engine's one skin over joint identifiers, with
 *   correctives of any coordinate. Then that skin, or a query its generator
 *   registers, replaces this type.
 */
export interface IAutoMovieSweepBinding {
  /** One humanoid bone identity per spine control, in spine order. */
  points: AutoMovieHumanoidBone[];

  /**
   * One tuple per station in station order. A single bone follows one link, and
   * two bones blend their turns at a spherical midpoint.
   */
  stations: Array<
    [AutoMovieHumanoidBone] | [AutoMovieHumanoidBone, AutoMovieHumanoidBone]
  >;
}
