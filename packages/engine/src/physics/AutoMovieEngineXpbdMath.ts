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
 * The rigid-body corrections of XPBD.
 *
 * After Müller et al. 2020, "Detailed Rigid Body Simulation with Extended
 * Position Based Dynamics", section 3.3, with compliance from Macklin et al.
 * 2016, "XPBD". A kinematic body has zero inverse mass and inertia and never
 * moves; a null `second` is the fixed world.
 */
export namespace AutoMovieEngineXpbdMath {
  /**
   * Read a body's generalized inverse mass (Müller et al. 2020, eq. 2, 3).
   *
   * Positional along unit `n` at arm `r`: `w = 1/m + (r × n)ᵀ I⁻¹ (r × n)`;
   * angular: `w = nᵀ I⁻¹ n`.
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
   * Prepare a compliant positional correction (Müller et al. 2020, 3.3.1).
   *
   * It closes gap `c` along unit `n`, from the first point toward the second:
   * `Δλ = (c - α̃ λ) / (wA + wB + α̃)` with `α̃ = α / h²`; the impulse
   * `p = Δλ n` moves the first body by `+p` and the second by `-p`.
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
   * Apply a positional impulse at two arms.
   *
   * The first body moves by `+p` through `1/m` and `I⁻¹ (r × p)`, the second
   * by `-p`.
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
   * Apply a velocity impulse at two arms (Müller et al. 2020, 3.6).
   *
   * The first body gains `+p`, the second `-p`.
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
   * Apply an angular velocity impulse.
   *
   * The first body gains `I⁻¹ p`, the second loses its own `I⁻¹ p`.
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
   * Close a point attachment's gap as one 3×3 block.
   *
   * The ball joint of Müller et al. 2020, 3.3.1, its rows solved together:
   * `p = K⁻¹ d` with `K = Σ (1/m) E - [r]× I⁻¹ [r]×`, so one correction
   * closes the whole linearized gap. The first body moves by `+p`, the second
   * by `-p`.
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
   * Remove a relative rotation vector as one block.
   *
   * `p = K⁻¹ θ` with `K = I_A⁻¹ + I_B⁻¹` turns the first body by `I_A⁻¹ p`
   * and the second by `-I_B⁻¹ p`.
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
   * Move a dynamic body by a small displacement.
   *
   * The centre moves by `linear` and the rotation by
   * `q ← normalize(q + ½ [w, 0] q)` with `w` = `angular`.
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
