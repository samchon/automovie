import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IStaggerRecoveryPhaseState } from "./IStaggerRecoveryPhaseState";

/**
 * A span's start, final centre of pressure and prepared trajectory.
 */
export interface IStaggerRecoveryPhase {
  /**
   * Its start, seconds since the push.
   */
  start: number;

  /**
   * The centre of pressure at its end, from the entry's centre of mass.
   */
  p: IAutoMovieVector3;

  /**
   * Pressure, travel and velocity at an elapsed second in this phase.
   */
  read(t: number): IStaggerRecoveryPhaseState;
}
