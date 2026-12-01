import type { IAutoMovieVector3 } from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/**
 * The smoothest timed curve through points, continuous through its jerk.
 *
 * Use it for a drone, a camera or a crane's hook that must not swing. It may
 * overshoot between unevenly timed points, so for a limb or a contact use
 * `AutoMovieEngineMotionKeyCurve`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionMinimumSnap {
  /** A point the curve passes. */
  export interface IKey {
    /** Film seconds, strictly increasing. */
    seconds: number;

    /** The point, world metres. */
    position: IAutoMovieVector3;

    /** The velocity there, metres per second; free when absent. */
    velocity?: IAutoMovieVector3;

    /** The acceleration there, metres per second squared; free when absent. */
    acceleration?: IAutoMovieVector3;
  }

  /** The curve at a second. */
  export interface IState {
    /** The point, world metres. */
    position: IAutoMovieVector3;

    /** Metres per second. */
    velocity: IAutoMovieVector3;

    /** Metres per second squared. */
    acceleration: IAutoMovieVector3;

    /** Metres per second cubed. */
    jerk: IAutoMovieVector3;

    /** Metres per second to the fourth. */
    snap: IAutoMovieVector3;
  }

  /** A prepared curve. */
  export interface IPrepared {
    /** The first key's film second. */
    from: number;

    /** The last key's film second. */
    to: number;

    /** The curve at a film second, its ends held. */
    at: (seconds: number) => IState;
  }

  /** Why a curve is refused. */
  export type RefusalKind = "keys" | "seconds";

  /**
   * Prepares the piecewise polynomial through keys whose integrated squared
   * snap is least.
   *
   * The program is solved by `AutoMovieEngineSparseQuadratic`.
   *
   * Follows Mellinger and Kumar 2011, and drake a09e193,
   * `kinematic_trajectory_optimization.cc`, BSD-3.
   *
   * @param keys The keys, at least two, at rest where the ends state no
   *   velocity.
   * @returns The curve, or a refusal: `keys` (axis `keys`) too few: give two;
   *   `seconds` (axis `keys[i].seconds`) that do not increase: move the key
   *   later.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    keys: readonly IKey[],
  ): IAutoMovieEnginePrepared<IPrepared> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionMinimumSnap.prepare", [keys]);
  }
}
