import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IStaggerRecoveryStep } from "./IStaggerRecoveryStep";
import type { IStaggerRecoveryTrajectories } from "./IStaggerRecoveryTrajectories";

/**
 * A recovery from a push: its steps and the centre of mass's trajectory.
 */
export interface IStaggerRecovery extends IStaggerRecoveryTrajectories {
  /**
   * The steps, in order, the closing step last.
   */
  steps: IStaggerRecoveryStep[];

  /**
   * The extrapolated centre of mass caught by the last catching step, from
   * the entry's centre of mass over the floor, world metres.
   */
  caught: IAutoMovieVector3;

  /**
   * When the centre of mass has come to rest, seconds since the action's
   * start.
   */
  settled: number;

  /**
   * The entry's centre of mass, world metres, the origin of `trajectory`'s
   * travel.
   */
  centre: IAutoMovieVector3;
}
