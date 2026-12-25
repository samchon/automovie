import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IRootCurves } from "../curve-writing/IRootCurves";

/** A frame that additions move, with where they want it. */
export interface IMovedFrame {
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

  /** The same for the check, under the first of the additions. */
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
