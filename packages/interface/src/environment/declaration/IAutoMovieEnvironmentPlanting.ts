import type { IAutoMovieEnvironmentDisk } from "./IAutoMovieEnvironmentDisk";
import type { IAutoMovieEnvironmentOutline } from "./IAutoMovieEnvironmentOutline";
import type { IAutoMovieEnvironmentSpecies } from "./IAutoMovieEnvironmentSpecies";

/**
 * Plants scattered over an area, each standing on the finished ground, upright
 * unless the planting leans.
 *
 * The places are random points that keep `spacing`, by the Poisson disk sampling
 * of Bridson 2007, "Fast Poisson Disk Sampling in Arbitrary Dimensions". A plant
 * whose stem would reach a pad, a path, a hole, the edge of a water or the parcel's
 * border is left out, and so is one in a water, unless its species states a depth.
 * One outside its species' `footing` is left out too. Unless the stated `count`
 * stands all the same, a finding gives the farthest measure beside the stated range.
 */
export interface IAutoMovieEnvironmentPlanting {
  /**
   * Id, unique among the terrain's plantings. Their population is
   * `plantings/<id>`. Slashes may group it, as in `woods/north`.
   */
  id: string;

  /** Where they grow. */
  area: IAutoMovieEnvironmentOutline | IAutoMovieEnvironmentDisk;

  /**
   * Least distance between two stems, metres. When absent, the widest trunk of
   * its species at their scale: the least distance at which no two trunks of
   * the species overlap, since each radius is at most half of it. It is that
   * bound only, not a spacing that woods are known to keep.
   *
   * @exclusiveMinimum 0
   */
  spacing?: number;

  /**
   * How many stand, drawn at random among the plants that fit; all when absent.
   * When fewer fit, those stand, and a finding gives their number.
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

  /**
   * How far each species' `heights` and `trunks` reach from its model's own,
   * from 0, every plant its model's size, to 1, the whole ranges; 1 when
   * absent. A range `[a, b]` over the model's `m` gives shares from
   * `1 + variation (a / m - 1)` to `1 + variation (b / m - 1)`, the
   * interpolation of `populate` in ProcThreeTree `68fe2ed`
   * (`src/forest/plan.js`, MIT).
   *
   * @minimum 0
   * @maximum 1
   */
  variation?: number;

  /**
   * A lean its plants share, as a wood leans before the prevailing wind;
   * upright when absent.
   */
  lean?: IAutoMovieEnvironmentPlanting.ILean;
}

export namespace IAutoMovieEnvironmentPlanting {
  /**
   * Each plant leans about its stem's foot by its own angle up to `most`, toward
   * the shared heading turned by its own share of `spread`.
   */
  export interface ILean {
    /**
     * The shared heading, degrees about the vertical from the terrain's `+Z`
     * toward its `+X`.
     */
    toward: number;

    /**
     * The greatest lean from the vertical, degrees.
     *
     * @minimum 0
     * @exclusiveMaximum 90
     */
    most: number;

    /**
     * The most that a plant's heading turns from `toward` either way, degrees; 0
     * when absent.
     *
     * @minimum 0
     * @maximum 180
     */
    spread?: number;
  }
}
