/** Prepare the initial trajectory. */
export interface IAutoMovieMotionFlightLaunchLaw {
  /** The selected flight law. */
  readonly type: "flightLaunch";

  /** Name of the launch binding. */
  readonly launch: string;
}
