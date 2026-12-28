import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieRigFactor } from "../../rig/IAutoMovieRigFactor";
import type { IAutoMovieStagingMeasure } from "../measure/IAutoMovieStagingMeasure";
import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieStagingInterval } from "../term/IAutoMovieStagingInterval";
import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";
import type { IAutoMovieStagingAdditionLaw } from "./IAutoMovieStagingAdditionLaw";
import type { IAutoMovieStagingAdditionTarget } from "./IAutoMovieStagingAdditionTarget";

/**
 * A function of time that lies over the coordinates or over a frame of a body.
 *
 * Additions sum up. None switches another one off. It is no wish: every relation and
 * every goal counts before it, so it never breaks a contact, and the report states how
 * much of each addition was taken away. One that moves a frame lets the coordinates
 * follow as far as the wishes leave them free.
 */
export interface IAutoMovieStagingAddition extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "addition";

  /** When it lies over the motion. */
  readonly during: IAutoMovieStagingInterval;

  /** What it changes, each with its own factor. */
  readonly on: readonly IAutoMovieStagingAdditionTarget[];

  /** The function. */
  readonly law: IAutoMovieStagingAdditionLaw;

  /**
   * Its size over time, on top of `law`. Absent, 1. It starts and ends with
   * the ramps below.
   */
  readonly size?: IAutoMovieStagingScalar;

  /** A measure of the motion that also scales it. Absent, none does. */
  readonly follows?: IAutoMovieStagingAddition.IFollow;

  /**
   * Seconds over which it grows from nothing at its begin and fades at its end.
   *
   * @minimum 0
   */
  readonly ramp: IAutoMovieStagingNumber;
}
export namespace IAutoMovieStagingAddition {
  /** A size that follows the motion below it. */
  export interface IFollow {
    /** What is measured, before any addition. */
    readonly measure: IAutoMovieStagingMeasure;

    /**
     * Factor over the measured value, linear between rows and constant beyond.
     *
     * @minItems 1
     */
    readonly factors: readonly IAutoMovieRigFactor[];
  }
}
