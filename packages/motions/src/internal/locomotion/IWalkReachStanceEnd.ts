import type { IAutoMovieVector3 } from "@automovie/interface";

import type { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import type { prepareHumanFootPivot } from "../foot-support/prepareHumanFootPivot";

/**
 * An end of the sole a foot turns about.
 */
export interface IWalkReachStanceEnd {
  /**
   * Its world place on a placed foot, at a toe flexion.
   */
  point: ReturnType<typeof prepareHumanFootPoint>;

  /**
   * The foot pitched about it.
   */
  pivot: ReturnType<typeof prepareHumanFootPivot>;

  /**
   * Its place in the foot's frame.
   */
  offset: IAutoMovieVector3;
}
