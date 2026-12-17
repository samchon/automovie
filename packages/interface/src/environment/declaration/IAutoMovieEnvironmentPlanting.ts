import type { IAutoMovieEnvironmentDisk } from "./IAutoMovieEnvironmentDisk";
import type { IAutoMovieEnvironmentOutline } from "./IAutoMovieEnvironmentOutline";
import type { IAutoMovieEnvironmentSpecies } from "./IAutoMovieEnvironmentSpecies";

/**
 * Plants scattered over an area, each upright on the finished ground.
 *
 * One plant stands at a random point of each cell of a grid, which keeps
 * neighbours apart by `spacing`: jittered sampling of Cook 1986, "Stochastic
 * Sampling in Computer Graphics". A plant whose stem would reach a pad, a path, a
 * hole, water or the parcel's border is left out.
 */
export interface IAutoMovieEnvironmentPlanting {
  /** Id, unique among the terrain's plantings. */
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
   * How many stand, drawn at random among the free cells; all when absent. More
   * than the free cells is refused with their number.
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
