import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieResolvedRig } from "../resolved/IAutoMovieResolvedRig";
import type { IAutoMovieStagedLoose } from "./IAutoMovieStagedLoose";
import type { IAutoMovieStagedParted } from "./IAutoMovieStagedParted";
import type { IAutoMovieStagedPlacement } from "./IAutoMovieStagedPlacement";

/** One body of a compiled motion. */
export interface IAutoMovieStagedBody {
  /** Id in the staging. */
  readonly id: string;

  /** Its rig with everything that a player reads. */
  readonly rig: IAutoMovieResolvedRig;

  /** When it exists. Outside these seconds it has no state. */
  readonly exists: readonly IAutoMovieMotionInterval[];

  /**
   * The curve of each coordinate, by its number in the rig. -1 does not move and
   * keeps its number in `still`.
   */
  readonly coordinates: Int32Array;

  /** The value of each coordinate without a curve, by its number in the rig. */
  readonly still: Float64Array;

  /**
   * What places its root, by interval. The intervals follow each other without
   * a gap over the time in which it exists.
   */
  readonly placements: readonly IAutoMovieStagedPlacement[];

  /** The stored states of its loose parts. */
  readonly loose: readonly IAutoMovieStagedLoose[];

  /**
   * Its links that come off, in the order of the seconds at which they do. Absent, none
   * does.
   */
  readonly parted?: readonly IAutoMovieStagedParted[];

  /**
   * Its couplings that close a loop of joints and let go for good, in the order of the
   * seconds at which they do. Absent, none does.
   */
  readonly opened?: readonly IAutoMovieStagedBody.IOpened[];
}
export namespace IAutoMovieStagedBody {
  /** A closed loop of joints that lets go. */
  export interface IOpened {
    /** Number of the coupling in the rig. */
    readonly coupling: number;

    /** Second from which on it holds nothing. */
    readonly second: number;
  }
}
