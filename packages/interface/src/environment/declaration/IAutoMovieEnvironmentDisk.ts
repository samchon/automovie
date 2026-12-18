import type { IAutoMovieEnvironmentPlanPoint } from "./IAutoMovieEnvironmentPlanPoint";

/** A round area of a plan. */
export interface IAutoMovieEnvironmentDisk {
  /** Discriminator. */
  type: "disk";

  /** Its centre. */
  center: IAutoMovieEnvironmentPlanPoint;

  /**
   * Its radius, metres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;
}
