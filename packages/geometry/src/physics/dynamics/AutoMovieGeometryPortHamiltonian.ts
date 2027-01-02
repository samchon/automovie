import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { canonicalRate, portRate } from "../../internal/port-hamiltonian";

/**
 * Instantaneous state derivatives for a supplied energy gradient.
 *
 * Use consistent state and time units. Supply finite binary64 entries scaled
 * to avoid underflow. The caller chooses the energy and integrates the state.
 */
export namespace AutoMovieGeometryPortHamiltonian {
  /** A fresh state derivative or findings in input order, then the first overflow. */
  export type IResult = IAutoMovieResult<Float64Array, IAutoMovieGeometryError, null>;

  /**
   * Evaluate (J - R) grad H + U in state order.
   *
   * Supply square row-major matrices of the gradient's dimension. The caller
   * guarantees skew J and symmetric positive semidefinite R for passivity.
   * Then the continuous energy rate is grad H dot U minus grad H dot R grad H,
   * plus the explicit time derivative of H for a moving target.
   *
   * @param gradient Partial derivatives of energy with respect to the state.
   * @param interconnection J, mapping the gradient to conservative rates.
   * @param dissipation R, mapping the gradient to rates to subtract.
   * @param input U, additive state rates after any port mapping.
   */
  export function rate(
    gradient: ArrayLike<number>,
    interconnection: ArrayLike<number>,
    dissipation: ArrayLike<number>,
    input: ArrayLike<number>,
  ): IResult {
    return portRate(gradient, interconnection, dissipation, input);
  }

  /**
   * Evaluate one canonical coordinate and its conjugate momentum.
   *
   * J has upper entry 1 and lower entry -1. Only momentum receives
   * damping and external force. The result is in coordinate, momentum order.
   *
   * @param gradient Energy derivatives in coordinate, momentum order.
   * @param damping Nonnegative generalized force per unit coordinate speed.
   * @param force External generalized force.
   */
  export function canonical(
    gradient: Readonly<AutoMovieVector2Tuple>,
    damping: number,
    force: number,
  ): IResult {
    return canonicalRate(gradient, damping, force);
  }
}
