import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { IHumanCarriedCouplingCoupleKeyed } from "./IHumanCarriedCouplingCoupleKeyed";

/**
 * A second helper on the borne body's other side: its body and its key.
 */
export interface IHumanCarriedCouplingCoupleSecond {
  /**
   * The second helper's body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The borne body's key on the second helper.
   */
  keyed: IHumanCarriedCouplingCoupleKeyed;
}
