import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IRootCurves } from "../curve-writing/IRootCurves";

/** A frame that additions move, with where they want it. */
export interface IMovedFrame {
  /** Windows of one frame within this fit share a number. */
  readonly group?: number;

  /** The targets that move it, in the order of the statements. */
  readonly targets: readonly IMovedFrame.ITarget[];

  /** From the first begin to the last end of these additions, as far as the bodies exist. */
  readonly interval: IAutoMovieMotionInterval;

  /** Its wanted place and attitude in the world. One that no addition changes is that of the movement below. */
  readonly curves: IRootCurves;

  /** Whether an addition asks for its place. */
  readonly shift: boolean;

  /** Whether an addition asks for its attitude. */
  readonly turn: boolean;

  /**
   * Whether the one of both that no addition asks for stays as far as the other lets it. So it is for a frame
   * that goes with the root of its body, since the movement below gives that root a place and an attitude. How a
   * frame behind joints turns or goes when only the other is asked for is left to these joints.
   */
  readonly keeps: boolean;

  /** Place and attitude for the check, under the first of the additions. */
  readonly wanted: readonly AutoMovieKinematicsBaseChecking.IWanted[];

  /** Seconds at which the bodies are solved first: both ends, where the additions bend, and the moments. */
  readonly seconds: readonly number[];
}
export namespace IMovedFrame {
  /** One target of an addition. */
  export interface ITarget {
    /** Number of the addition. */
    readonly statement: number;

    /** Number of the frame in the list of its targets. */
    readonly target: number;

    /** Its seconds. */
    readonly interval: IAutoMovieMotionInterval;

    /** The shift that it asks for in the axes that it states, metres, with the speed of the frame in it. */
    readonly move: IAutoMovieStagedCurve;

    /** The turn about these axes as a rotation vector, degrees, with the speed of the frame in it. */
    readonly turn: IAutoMovieStagedCurve;
  }
}
