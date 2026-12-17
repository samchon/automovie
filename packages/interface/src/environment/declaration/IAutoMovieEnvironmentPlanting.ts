import type { IAutoMovieEnvironmentDisk } from "./IAutoMovieEnvironmentDisk";
import type { IAutoMovieEnvironmentOutline } from "./IAutoMovieEnvironmentOutline";
import type { IAutoMovieEnvironmentSpecies } from "./IAutoMovieEnvironmentSpecies";

/**
 * Plants scattered over an area, each upright on the finished ground.
 *
 * The places are random points that keep `spacing`, by the Poisson disk sampling
 * of Bridson 2007, "Fast Poisson Disk Sampling in Arbitrary Dimensions". A plant
 * whose stem would reach a pad, a path, a hole, water or the parcel's border is
 * left out.
 */
export interface IAutoMovieEnvironmentPlanting {
  /**
   * Id, unique among the terrain's plantings, and the name of their instance set.
   * Slashes may group it, as in `woods/north`, but not below `ground`, `paths`,
   * `regions` or `water`.
   */
  id: string;

  /** Where they grow. */
  area: IAutoMovieEnvironmentOutline | IAutoMovieEnvironmentDisk;

  /**
   * Least distance between two stems, metres.
   *
   * @exclusiveMinimum 0
   */
  spacing: number;

  /**
   * How many stand, drawn at random among the plants that fit; all when absent.
   * More than fit is refused with their number.
   *
   * @type uint32
   * @minimum 1
   */
  count?: number;

  /**
   * What grows.
   *
   * @minItems 1
   */
  species: readonly IAutoMovieEnvironmentSpecies[];
}
