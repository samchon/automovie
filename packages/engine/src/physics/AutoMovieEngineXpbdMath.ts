import type { IAutoMovieVector3 } from "@automovie/interface";

import { applyXpbdAngularVelocityPair } from "../internal/xpbd-dynamics/applyXpbdAngularVelocityPair";
import { applyXpbdPointCorrection } from "../internal/xpbd-dynamics/applyXpbdPointCorrection";
import { applyXpbdPositionPair } from "../internal/xpbd-dynamics/applyXpbdPositionPair";
import { applyXpbdRotationCorrection } from "../internal/xpbd-dynamics/applyXpbdRotationCorrection";
import { applyXpbdVelocityPair } from "../internal/xpbd-dynamics/applyXpbdVelocityPair";
import { displaceXpbdBody } from "../internal/xpbd-dynamics/displaceXpbdBody";
import { prepareXpbdPositionalCorrection } from "../internal/xpbd-dynamics/prepareXpbdPositionalCorrection";
import { readXpbdConstraintWeight } from "../internal/xpbd-dynamics/readXpbdConstraintWeight";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";

/**
 * The rigid-body corrections of extended position-based dynamics (Mueller,
 * Macklin, Chentanez, Jeschke and Kim 2020, "Detailed Rigid Body Simulation
 * with Extended Position Based Dynamics", SCA, section 3.3; compliance from
 * Macklin, Mueller and Chentanez 2016, "XPBD: Position-Based Simulation of
 * Compliant Constrained Dynamics", MIG).
 *
 * Each correction moves the bodies' centres and rotations; a kinematic body has
 * zero inverse mass and inertia and is never moved. `second` may be null for
 * the fixed world.
 */
export namespace AutoMovieEngineXpbdMath {
  /**
   * A body's generalized inverse mass (Mueller et al. 2020, eq. 2 and 3): for a
   * positional correction along unit `n` at arm `r` from its centre, `w = 1/m +
   * (r x n)^T I^-1 (r x n)`; for an angular one, `w = n^T I^-1 n`.
   *
   * @param body The body, or null for the fixed world.
   * @param n Unit world direction.
   * @param arm World arm from the centre; absent for an angular correction.
   * @returns The generalized inverse mass; zero for the world or a kinematic
   *   body.
   */
  export function weight(
    body: AutoMovieEngineXpbdBody | null,
    n: IAutoMovieVector3,
    arm?: IAutoMovieVector3,
  ): number {
    return readXpbdConstraintWeight(body, n, arm);
  }

  /**
   * A positional correction (Mueller et al. 2020, section 3.3.1): close the gap
   * `c` between the point at `armA` of `first` and the point at `armB` of
   * `second` along unit `n`, which points from the first point toward the
   * second, with compliance `alpha` over substep `h`: `dlambda = (c -
   * alphaTilde lambda) / (wA + wB + alphaTilde)`, `alphaTilde = alpha / h^2`,
   * and the impulse `p = dlambda n` moves the first body by `+p` and the second
   * by `-p`.
   *
   * @param alpha Compliance, metres per newton.
   * @param h The substep, seconds.
   * @returns The multiplier's change, newton seconds squared, of one correction
   *   with the multiplier accumulated this step.
   */
  export function preparePositional(
    alpha: number,
    h: number,
  ): (
    first: AutoMovieEngineXpbdBody,
    second: AutoMovieEngineXpbdBody | null,
    n: IAutoMovieVector3,
    c: number,
    armA: IAutoMovieVector3,
    armB: IAutoMovieVector3,
    lambda: number,
  ) => number {
    return prepareXpbdPositionalCorrection(alpha, h);
  }

  /**
   * Apply a positional impulse `p` at two arms: the first body moves by `+p`
   * through `1/m` and `I^-1 (r x p)`, the second by `-p`.
   *
   * @param first The first body.
   * @param second The second body, or null for the world.
   * @param p World impulse, newton seconds squared per second.
   * @param armA World arm on the first body.
   * @param armB World arm on the second body.
   */
  export function apply(
    first: AutoMovieEngineXpbdBody,
    second: AutoMovieEngineXpbdBody | null,
    p: IAutoMovieVector3,
    armA: IAutoMovieVector3,
    armB: IAutoMovieVector3,
  ): void {
    applyXpbdPositionPair(first, second, p, armA, armB);
  }

  /**
   * A velocity impulse at two arms (Mueller et al. 2020, section 3.6): the
   * first body gains `+p`, the second `-p`.
   *
   * @param first The first body.
   * @param second The second body, or null for the world.
   * @param p World impulse, newton seconds.
   * @param armA World arm on the first body.
   * @param armB World arm on the second body.
   */
  export function impulse(
    first: AutoMovieEngineXpbdBody,
    second: AutoMovieEngineXpbdBody | null,
    p: IAutoMovieVector3,
    armA: IAutoMovieVector3,
    armB: IAutoMovieVector3,
  ): void {
    applyXpbdVelocityPair(first, second, p, armA, armB);
  }

  /**
   * An angular velocity impulse: the first body gains `I^-1 p`, the second
   * loses `I^-1 p`.
   *
   * @param first The first body.
   * @param second The second body, or null for the world.
   * @param p World angular impulse, newton metre seconds.
   */
  export function spin(
    first: AutoMovieEngineXpbdBody,
    second: AutoMovieEngineXpbdBody | null,
    p: IAutoMovieVector3,
  ): void {
    applyXpbdAngularVelocityPair(first, second, p);
  }

  /**
   * A point attachment solved as one block (the ball joint of Mueller et al.
   * 2020, sec. 3.3.1, with its three rows solved together): the impulse `p =
   * K^-1 d` closes the gap `d` from the first point to the second, with `K =
   * sum (1/m) E - [r]x I^-1 [r]x` over both bodies, so one correction closes
   * the whole linearized gap whatever the inertia's anisotropy; the first body
   * moves by `+p`, the second by `-p`.
   *
   * @param first The first body.
   * @param second The second body, or null for the world.
   * @param d World gap from the first point to the second, metres.
   * @param armA World arm of the first point from its body's centre.
   * @param armB World arm of the second point from its body's centre.
   */
  export function point(
    first: AutoMovieEngineXpbdBody,
    second: AutoMovieEngineXpbdBody | null,
    d: IAutoMovieVector3,
    armA: IAutoMovieVector3,
    armB: IAutoMovieVector3,
  ): void {
    applyXpbdPointCorrection(first, second, d, armA, armB);
  }

  /**
   * A rotation removed as one block: the angular impulse `p = K^-1 theta` with
   * `K = I_A^-1 + I_B^-1` removes the whole rotation vector `theta`, turning
   * the first body by `I_A^-1 p` and the second by `-I_B^-1 p`.
   *
   * @param first The first body.
   * @param second The second body, or null for the world.
   * @param theta World rotation vector to remove, radians.
   */
  export function rotation(
    first: AutoMovieEngineXpbdBody,
    second: AutoMovieEngineXpbdBody | null,
    theta: IAutoMovieVector3,
  ): void {
    applyXpbdRotationCorrection(first, second, theta);
  }

  /**
   * Move a dynamic body by a small displacement: its centre by `linear` and its
   * rotation by the rotation vector `angular`, `q <- normalize(q + 1/2 [w, 0]
   * q)`, the update every position correction applies.
   *
   * @param body The body; a kinematic one is left as it is.
   * @param linear World translation of its centre, metres.
   * @param angular World rotation vector, radians.
   */
  export function displace(
    body: AutoMovieEngineXpbdBody,
    linear: IAutoMovieVector3,
    angular: IAutoMovieVector3,
  ): void {
    displaceXpbdBody(body, linear, angular);
  }
}
