import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IStaggerRecovery } from "../stagger-recover/IStaggerRecovery";
import type { StaggerFixedEntry } from "./StaggerFixedEntry";

/**
 * A stagger's push, its prepared entry geometry and its recovery.
 */
export interface IAdmittedStagger {
  /**
   * The push's floor direction, world, unit length.
   */
  push: IAutoMovieVector3;

  /**
   * The righting's seconds, the manner's tempo applied.
   */
  righting: number;

  /**
   * The entry geometry the recovery and its limit read.
   */
  fixed: StaggerFixedEntry;

  /**
   * The recovery's steps and trajectories, or null when no steps catch the push.
   */
  recovery: IStaggerRecovery | null;
}
