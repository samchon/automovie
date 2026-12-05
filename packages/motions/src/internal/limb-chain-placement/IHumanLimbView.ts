import type { IAutoMoviePose } from "@automovie/interface";

/**
 * The records one limb's fit reads.
 */
export interface IHumanLimbView {
  /**
   * The pose with only the records the fit reads: the caller's root and other
   * members, and the caller's own joint records in their order.
   */
  pose: IAutoMoviePose;

  /**
   * The index of each of those records among the whole pose's joints, rising.
   */
  at: readonly number[];

  /** The seed's upper and lower records in the reduced pose, when requested. */
  seed?: readonly [upper: number, lower: number];
}
