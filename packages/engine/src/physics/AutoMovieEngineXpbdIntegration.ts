import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareDeriveXpbdVelocity } from "../internal/xpbd-dynamics/prepareDeriveXpbdVelocity";
import { preparePredictXpbdBody } from "../internal/xpbd-dynamics/preparePredictXpbdBody";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";

/**
 * The integration of one extended position-based dynamics substep (Mueller,
 * Macklin, Chentanez, Jeschke and Kim 2020, Algorithm 2): the prediction before
 * the position passes and the velocity derivation after them.
 */
export namespace AutoMovieEngineXpbdIntegration {
  /**
   * Integrate one body's velocities and predict its pose; carry a kinematic
   * body to its set pose. The previous pose is kept for the derivation:
   * velocities gain gravity and the accumulated wrench over the substep, the
   * angular one with the gyroscopic term `w x I w`, then the pose advances by
   * them, the orientation by `q + 1/2 h [w, 0] q` normalized.
   *
   * @param gravity World gravitational acceleration, metres per second squared.
   * @param h The substep, seconds.
   * @param derive The same substep's prepared velocity derivation.
   * @returns The prediction of one body.
   */
  export function preparePredict(
    gravity: IAutoMovieVector3,
    h: number,
    derive: (body: AutoMovieEngineXpbdBody) => void = prepareDerive(h),
  ): (body: AutoMovieEngineXpbdBody) => void {
    return preparePredictXpbdBody(gravity, h, derive);
  }

  /**
   * Re-derive a body's velocities from its pose change over the substep: `v =
   * dx / h`, `w = 2 vec(dq q^-1) / h` on the shorter arc.
   *
   * @param h The substep, seconds.
   * @returns The derivation of one body.
   */
  export function prepareDerive(
    h: number,
  ): (body: AutoMovieEngineXpbdBody) => void {
    return prepareDeriveXpbdVelocity(h);
  }
}
