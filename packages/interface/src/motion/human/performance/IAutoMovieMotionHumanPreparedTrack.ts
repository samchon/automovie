import type { IAutoMovieMotionHumanPreparedAim } from "./IAutoMovieMotionHumanPreparedAim";
import type { IAutoMovieMotionHumanPreparedCompression } from "./IAutoMovieMotionHumanPreparedCompression";
import type { IAutoMovieMotionHumanPreparedGoals } from "./IAutoMovieMotionHumanPreparedGoals";
import type { IAutoMovieMotionHumanPreparedJoint } from "./IAutoMovieMotionHumanPreparedJoint";
import type { IAutoMovieMotionHumanPreparedLevel } from "./IAutoMovieMotionHumanPreparedLevel";
import type { IAutoMovieMotionHumanPreparedLimb } from "./IAutoMovieMotionHumanPreparedLimb";
import type { IAutoMovieMotionHumanPreparedPosture } from "./IAutoMovieMotionHumanPreparedPosture";
import type { IAutoMovieMotionHumanPreparedProp } from "./IAutoMovieMotionHumanPreparedProp";
import type { IAutoMovieMotionHumanPreparedRoot } from "./IAutoMovieMotionHumanPreparedRoot";

/**
 * One prepared track of a motion, evaluated in list order.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export type IAutoMovieMotionHumanPreparedTrack =
  | IAutoMovieMotionHumanPreparedRoot
  | IAutoMovieMotionHumanPreparedJoint
  | IAutoMovieMotionHumanPreparedLimb
  | IAutoMovieMotionHumanPreparedAim
  | IAutoMovieMotionHumanPreparedLevel
  | IAutoMovieMotionHumanPreparedCompression
  | IAutoMovieMotionHumanPreparedProp
  | IAutoMovieMotionHumanPreparedPosture
  | IAutoMovieMotionHumanPreparedGoals;
