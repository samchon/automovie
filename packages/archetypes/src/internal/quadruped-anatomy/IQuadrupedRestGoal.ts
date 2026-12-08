import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One limb's solved rest goal at a sample.
 */
export interface IQuadrupedRestGoal {
  /**
   * The terminal endpoint on its floor footprint, model metres.
   */
  foot: IAutoMovieVector3;

  /**
   * The five solved joints, root to terminal, model metres.
   */
  chain: IAutoMovieVector3[];

  /**
   * The neutral terminal bar's length, metres.
   */
  terminal: number;
}
