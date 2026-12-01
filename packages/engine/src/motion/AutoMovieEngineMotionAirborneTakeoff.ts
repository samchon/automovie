import type {
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieQuaternion,
  IAutoMovieSolveAirborneTakeoff,
} from "@automovie/interface";

import { SolveAirborneTakeoffImplementation } from "./internal/SolveAirborneTakeoffImplementation";
import { AirborneTakeoffQuadrature as AirborneTakeoffQuadratureImplementation } from "./internal/AirborneTakeoffQuadrature";

/** Public take-off solving operations for Engine Motion. */
export namespace AutoMovieEngineMotionAirborneTakeoff {
  /** Newton iterations at most, a search work budget. */
  export const ITERATIONS: number =
    SolveAirborneTakeoffImplementation.ITERATIONS;
  /** Backtracking halvings at most per Newton iteration. */
  export const HALVINGS: number = SolveAirborneTakeoffImplementation.HALVINGS;
  /** Default angular residual tolerance, radians. */
  export const TOLERANCE: number = SolveAirborneTakeoffImplementation.TOLERANCE;

  /**
   * Integrate a finite vector-valued take-off seed with adaptive Simpson: a
   * panel's error is its Simpson rule against its two halves' over 15, the
   * same Richardson correction forms its value, and the worst panel splits
   * until the summed error meets the budget (Gander and Gautschi 2000,
   * "Adaptive Quadrature--Revisited", BIT 40, 84-101).
   *
   * @param props The interval, pure integrand, output-error measure and budget.
   * @returns The Richardson-corrected integral vector.
   */
  export function quadrature(props: IQuadratureProps): number[] {
    return AirborneTakeoffQuadratureImplementation(props);
  }

  /**
   * Solve for the take-off momentum that reaches the requested flight attitude.
   *
   * @param props The flight, take-off frame, request and bounds.
   * @returns The momentum, residual and whether the request is met.
   */
  export function solve(
    props: IAutoMovieSolveAirborneTakeoff.IProps,
  ): IAutoMovieSolveAirborneTakeoff.ISolution {
    return SolveAirborneTakeoffImplementation.solveAirborneTakeoff(props);
  }

  /**
   * Read Yeadon's somersault, tilt and twist angles in radians.
   *
   * @param frame The frame in which the attitude is measured.
   * @param q The body's orientation quaternion.
   * @returns The three attitude angles in radians.
   */
  export function angles(
    frame: IAutoMovieQuaternion,
    q: IAutoMovieQuaternion,
  ): IAutoMovieSolveAirborneTakeoff.IAngles {
    return SolveAirborneTakeoffImplementation.angles(frame, q);
  }

  /**
   * Read touchdown attitude with somersault and twist unwrapped across flight
   * knots.
   *
   * @param flight The body's orientation through flight.
   * @param frame The take-off frame.
   * @returns The unwrapped touchdown attitude in radians.
   */
  export function unwrapped(
    flight: IAutoMovieIntegrateAirborneRotation.IFlight,
    frame: IAutoMovieQuaternion,
  ): IAutoMovieSolveAirborneTakeoff.IAngles {
    return SolveAirborneTakeoffImplementation.unwrapped(flight, frame);
  }
  /** A vector integrand and the error budget {@link quadrature} meets. */
  export interface IQuadratureProps {
    /** Interval start, seconds. */
    t0: number;

    /** Interval end, seconds, after `t0`. */
    t1: number;

    /**
     * The integrand: pure and finite, returning one vector whose length is the
     * same at every second.
     */
    read: (seconds: number) => readonly number[];

    /** The error budget, nonnegative, in the unit of `error`. */
    tolerance: number;

    /**
     * Measure one panel's error from its componentwise absolute error
     * estimates and the current whole integral: nonnegative and norm-like;
     * `Infinity` asks for refinement.
     */
    error: (value: readonly number[], error: readonly number[]) => number;

    /**
     * An exact decomposition `error(value, e) = weights(value) · components(e)`
     * with nonnegative coordinates of fixed length, which lets the search skip
     * a full scan after each split. The caller guarantees the identity; absent,
     * every split rescans every panel.
     */
    separable?: IQuadratureSeparable;
  }

  /** The decomposition of an error measure, as separable states it. */
  export interface IQuadratureSeparable {
    /**
     * A panel's error coordinates, nonnegative, independent of the whole
     * integral.
     */
    components: (error: readonly number[]) => readonly number[];

    /**
     * The coordinates' current weights, nonnegative, recomputed once per
     * integral.
     */
    weights: (value: readonly number[]) => readonly number[];
  }
}
