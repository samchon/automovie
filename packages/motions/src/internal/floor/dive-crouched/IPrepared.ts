import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { Feet as DiveFeet } from "../../body-kinematics/dive/Feet";
import type { Lift as DiveLift } from "../../body-kinematics/dive/Lift";

/**
 * What `dive.plan` prepared for its `crouched`.
 */
export interface IPrepared {
  /**
   * The `crouch` `dive.plan` prepared.
   */
  crouch: number;

  /**
   * The `toeOff` `dive.plan` prepared.
   */
  toeOff: number;

  /**
   * The `lift` `dive.plan` prepared.
   */
  lift: DiveLift;

  /**
   * The `crouchedOn` `dive.plan` prepared.
   */
  crouchedOn: (
    ratio: number,
    on?: DiveFeet,
  ) => IAutoMovieMotionHumanPosture;

  /**
   * The `rolled` `dive.plan` prepared.
   */
  rolled: (lift: DiveLift) => DiveFeet;
}
