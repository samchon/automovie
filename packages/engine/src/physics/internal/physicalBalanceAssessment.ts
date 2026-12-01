/*
 * One capture-point assessment's shared state
 * (`AutoMovieEnginePhysicalBalance.assess`): the readings it was asked about, the
 * capture point and its rate, the support's centroid and the capture point's
 * direction from it, and the swing's timing; with the support outline, timing
 * and convergence rules its steps share.
 */
export namespace physicalBalanceAssessment {
  /*
   * The most passes the step's place and time take to agree.
   */
  export const PASSES: number = 20;

  /*
   * The step target's change, metres, below which its place and time agree.
   */
  export const SETTLED: number = 1e-4;

  export const MINIMUM_JERK: number = (10 * Math.sqrt(3)) / 3;
  export const CLEARANCE: number = 32;
  export const MINIMUM_SWING: number = 0.3;
}
