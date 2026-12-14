/** One speed and stride length of a limb's stride table. */
export interface IStepPlannerSample {
  /** The speed, metres per second. */
  speed: number;

  /** The stride length at that speed, metres. */
  length: number;
}
