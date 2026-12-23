/**
 * Prepare the initial trajectory.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionFlightLaunchLaw {
  /** The selected flight law. */
  readonly type: "flightLaunch";

  /** Name of the launch binding. */
  readonly launch: string;
}
