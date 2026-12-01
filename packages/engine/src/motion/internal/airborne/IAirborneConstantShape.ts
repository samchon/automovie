import type { physicalInertiaFactor } from "../../../physics/internal/physicalInertiaFactor";
import type { AutoMovieEngineMotionAirborneRotation } from "../../AutoMovieEngineMotionAirborneRotation";

/*
 * The copied numeric physical input a fixed-shape history owns.
 */
export interface IAirborneConstantShape {
  /*
   * One fixed root-frame tensor, never exposed or consumed by Jacobi.
   */
  matrix: number[][];

  /*
   * Covered physical seconds, absent for a constant defined for all time.
   */
  span?: AutoMovieEngineMotionAirborneRotation.IConstantSpan;

  /*
   * Clear permanently ends the closed-form capability of this epoch.
   */
  active: boolean;

  /*
   * Fixed-size native event counters only, without a caller callback.
   */
  statistics?: AutoMovieEngineMotionAirborneRotation.IStatistics;

  /*
   * Positive-definite operator made with the history; null preserves ordinary
   * invalid-inertia admission.
   */
  factor: physicalInertiaFactor.IPrepared | null | undefined;
}
