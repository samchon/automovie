import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieStagedLooseMemory } from "./IAutoMovieStagedLooseMemory";

/**
 * The stored states of one loose part.
 *
 * Between two steps each point follows the cubic through both places and both
 * speeds.
 */
export interface IAutoMovieStagedLoose {
  /** Number of the loose part in the rig. */
  readonly part: number;

  /** Seconds that are stored. */
  readonly interval: IAutoMovieMotionInterval;

  /** Seconds between two steps. */
  readonly step: number;

  /** Number of points. */
  readonly points: number;

  /**
   * Where each point comes from, when the part was cut, torn or joined at the begin of
   * this block. Absent, the points are those of the block before, and in the first
   * block those of the rig.
   */
  readonly from?: IAutoMovieStagedLoose.IOrigins;

  /**
   * The point numbers of its triangles, of its tetrahedra or, two for each, of the
   * pieces of its cord, as the rig states them. Absent, those of the block before, and
   * in the first block those of the rig. Whoever draws a part that was cut needs them.
   */
  readonly cells?: Uint32Array;

  /** Number of the link whose frame the places use, or -1 for the world. */
  readonly link: number;

  /** x, y, z of each point of each step, metres. */
  readonly places: Float32Array;

  /** x, y, z of the speed of each point of each step, metres per second. */
  readonly speeds: Float32Array;

  /**
   * x, y, z of each point of the rest shape that the part has at the end of the interval, as
   * the rig states its own, metres. Absent, it is that of the rig, or a later block tells it.
   */
  readonly rest?: Float64Array;

  /**
   * Opaque simulation resume handle kept beside places and speeds at the end of
   * the interval, for whoever continues from there. Absent, nothing was kept.
   */
  readonly memory?: IAutoMovieStagedLooseMemory;

  /** Greatest measured error of the cubic between two steps, metres. */
  readonly error: number;

  /**
   * Greatest depth by which the part still overlaps a solid at a step, metres.
   * 0 where none was found, `null` where it was not tested.
   */
  readonly depth: number | null;
}
export namespace IAutoMovieStagedLoose {
  /**
   * What the points of a block are made of. A point that a cut makes on a side lies
   * between two old ones, one inside a triangle between three and one inside a tetrahedron
   * between four. Several points may come from the same one.
   *
   * Each point has the same count of origins: four in a block where some point needs four,
   * else three. The lists over the number of points of the block tell which.
   */
  export interface IOrigins {
    /** Three or four numbers of points of the block before, for each point. */
    readonly points: Uint32Array;

    /** The weight of each of them. Those of a point add up to 1. */
    readonly weights: Float64Array;
  }
}
