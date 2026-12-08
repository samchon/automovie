import type {
  IAutoMovieMotionHumanSequentialConvex,
} from "@automovie/interface";

import type {
  IHumanCarriedCouplingFitRead,
} from "./IHumanCarriedCouplingFitRead";

/**
 * A stance and legs' reading: the change, the summed and the greatest gap
 * past the arms, and each gap, metres.
 */
export interface IReading extends IAutoMovieMotionHumanSequentialConvex.IEvaluation {
  /**
   * The registration read at the iterate.
   */
  read: IHumanCarriedCouplingFitRead;

  /**
   * Each grip's gap past its arm, metres.
   */
  gaps: number[];

  /**
   * The place of the greatest gap among them, -1 for none past its arm.
   */
  widest: number;
}
