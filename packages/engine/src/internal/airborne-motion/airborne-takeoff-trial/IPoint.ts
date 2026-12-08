import type {
  IAutoMovieIntegrateAirborneRotation,
  IAutoMovieSolveAirborneTakeoff,
} from "@automovie/interface";

/**
 * A physical trial at takeoff-frame momentum components, kg m squared per
 * second.
 *
 * Each member states physical momentum, actual radian endpoint/residual,
 * derivative availability and completed-flight ownership. An actual solved
 * trajectory accompanies every endpoint and residual. Only a search point
 * requiring angle derivatives materializes its Jacobian. The Newton and
 * continuation owners consume exactly these numeric results and the original
 * completed flight. Reuses the existing angle and flight contracts without a
 * second physical state, synthetic derivative or success flag.
 */
export interface IPoint {
  /**
   * Fresh local momentum coordinates.
   */
  local: number[];
  /**
   * Actual unwrapped endpoint in radians.
   */
  end: IAutoMovieSolveAirborneTakeoff.IAngles;
  /**
   * Endpoint minus the current full stage target, radians.
   */
  r: number[];
  /**
   * Angle derivatives for Newton, absent on residual-only and judged trials.
   */
  jacobian: number[][] | undefined;
  /**
   * The actual numeric flight whose endpoint and residual were observed.
   */
  flight: IAutoMovieIntegrateAirborneRotation.IFlight;
}
