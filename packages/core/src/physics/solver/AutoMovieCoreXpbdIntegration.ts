import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareDeriveXpbdVelocity } from "../../internal/xpbd-dynamics/prepareDeriveXpbdVelocity";
import { preparePredictXpbdBody } from "../../internal/xpbd-dynamics/preparePredictXpbdBody";
import type { AutoMovieCoreXpbdBody } from "./AutoMovieCoreXpbdBody";

/**
 * One XPBD substep's integration around its position passes.
 *
 * Prediction before them and velocity derivation after (Müller et al. 2020,
 * Algorithm 2).
 */
export namespace AutoMovieCoreXpbdIntegration {
  /**
   * Prepare a body's velocity integration and pose prediction.
   *
   * The previous pose is kept. Velocities gain gravity and the accumulated
   * wrench, the angular one with the gyroscopic `w × I w`; the orientation
   * advances by `q + ½ h [w, 0] q` normalized. A kinematic body moves to its
   * set pose.
   *
   * @param gravity World gravitational acceleration, metres per second squared.
   * @param h The substep, seconds.
   * @param derive The same substep's prepared velocity derivation.
   * @returns The prediction of one body.
   */
  export function preparePredict(
    gravity: IAutoMovieVector3,
    h: number,
    derive: (body: AutoMovieCoreXpbdBody) => void = prepareDerive(h),
  ): (body: AutoMovieCoreXpbdBody) => void {
    return preparePredictXpbdBody(gravity, h, derive);
  }

  /**
   * Prepare a body's velocity derivation from its pose change.
   *
   * `v = dx / h` and `w = 2 vec(dq q⁻¹) / h` on the shorter arc.
   *
   * @param h The substep, seconds.
   * @returns The derivation of one body.
   */
  export function prepareDerive(
    h: number,
  ): (body: AutoMovieCoreXpbdBody) => void {
    return prepareDeriveXpbdVelocity(h);
  }
}
