import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { IHumanPoseBones } from "../IHumanPoseBones";

/**
 * What `dive.plan` prepared for its `ankleMid`.
 */
export interface IPrepared {
  /**
   * The `readAnkles` `dive.plan` prepared.
   */
  readAnkles: IHumanPoseBones;

  /**
   * The `body` `dive.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;
}
