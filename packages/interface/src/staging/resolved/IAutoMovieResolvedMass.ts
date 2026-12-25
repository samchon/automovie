import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieStagedCurve } from "../compiled/IAutoMovieStagedCurve";

/**
 * The movement of the common mass of bodies that move together over one phase, or over a part of
 * one. The records of a phase follow each other without a gap.
 */
export interface IAutoMovieResolvedMass {
  /** Numbers of the bodies whose masses move together. */
  readonly bodies: Int32Array;

  /** Number of the phase. */
  readonly phase: number;

  /** Seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** Their mass with everything they carry, kilograms. */
  readonly mass: number;

  /** The centre of mass in the world over `interval`, metres. A curve of the kind `place`. */
  readonly centre: IAutoMovieStagedCurve;

  /** What all that bears them gives together, or `null` in a flight. */
  readonly load: IAutoMovieResolvedMass.ILoad | null;
}
export namespace IAutoMovieResolvedMass {
  /**
   * The sum of what contacts and holds give, over the time of the record. How they share it is
   * not told.
   */
  export interface ILoad {
    /** Newtons in world axes. */
    readonly force: IAutoMovieStagedCurve;

    /** Newton metres about the centre of mass, in world axes. */
    readonly moment: IAutoMovieStagedCurve;
  }
}
