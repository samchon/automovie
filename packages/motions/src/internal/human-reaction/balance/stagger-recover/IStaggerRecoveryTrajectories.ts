import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The trajectories of the spans, read at seconds since the push.
 */
export interface IStaggerRecoveryTrajectories {
  /**
   * The centre of mass's travel from the entry's.
   */
  trajectory: (t: number) => IAutoMovieVector3;

  /**
   * The centre of pressure on the floor, world metres.
   */
  pressure: (t: number) => IAutoMovieVector3;

  /**
   * The extrapolated centre of mass on the floor, world metres.
   */
  extrapolated: (t: number) => IAutoMovieVector3;
}
