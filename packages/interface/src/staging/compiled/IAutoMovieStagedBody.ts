import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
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

  /** Staging second when this body takes over its placement, inclusive from the right. Absent for untimed bodies. */
  readonly pickup?: number;

  /**
   * The curve of each coordinate, by its number in the rig. -1 does not move and
   * keeps its number in `still`.
   */
  readonly coordinates: Int32Array;

  /** The value of each coordinate without a curve, by its number in the rig. */
  readonly still: Float64Array;

  /**
   * How it was stated to start, where something places it anew at its first second. A frame
   * that is held at that second is read here. Absent, it starts as its curves begin.
   */
  readonly start?: IAutoMovieStagedBody.IStart;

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

  /** Initial state and changes of the ties in time order. Absent, no tie has memory. */
  readonly ties?: readonly IAutoMovieStagedBody.ITieChange[];
}
export namespace IAutoMovieStagedBody {
  /** What each coupling remembers from this second on, in rig order. */
  export interface ITieChange {
    readonly second: number;
    readonly states: readonly ITieState[];
  }

  /** The engagement and slack origin of a tie, and its last one-way stop if any. */
  export interface ITieState {
    readonly engaged: boolean;
    readonly at: number;
    readonly caught: number | null;
  }

  /** A pose of a body before anything has moved it. */
  export interface IStart {
    /** The root link in the world. */
    readonly root: IAutoMovieRigidTransform;

    /** The value of each coordinate, by its number in the rig. */
    readonly values: Float64Array;
  }

  /** A closed loop of joints that lets go. */
  export interface IOpened {
    /** Number of the coupling in the rig. */
    readonly coupling: number;

    /** Second from which on it holds nothing. */
    readonly second: number;
  }
}
