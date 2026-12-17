/** Drive an Ackermann vehicle over a bound course. */
export interface IAutoMovieMotionAckermannDrive {
  /** The operation to prepare. */
  readonly type: "ackermannDrive";

  /** Name of the vehicle and steering geometry binding. */
  readonly vehicle: string;

  /** Name of the trajectory and surface binding. */
  readonly course: string;
}
