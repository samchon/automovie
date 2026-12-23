/**
 * Drive an Ackermann vehicle over a bound course.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionAckermannDrive {
  /** The operation to prepare. */
  readonly type: "ackermannDrive";

  /** Name of the vehicle and steering geometry binding. */
  readonly vehicle: string;

  /** Name of the trajectory and surface binding. */
  readonly course: string;
}
