import type { IAutoMovieMotionHumanDive } from "@automovie/interface";

import type { Feet as DiveFeet } from "../../body-kinematics/dive/Feet";
import type { Lift as DiveLift } from "../../body-kinematics/dive/Lift";

/**
 * What `dive.plan` prepared for its `lift`.
 */
export interface IPrepared {
  /**
   * The `kind` `dive.plan` prepared.
   */
  kind: IAutoMovieMotionHumanDive.Kind;

  /**
   * The `excess` `dive.plan` prepared.
   */
  excess: (on?: DiveFeet) => DiveLift;

  /**
   * The `rolled` `dive.plan` prepared.
   */
  rolled: (lift: DiveLift) => DiveFeet;
}
