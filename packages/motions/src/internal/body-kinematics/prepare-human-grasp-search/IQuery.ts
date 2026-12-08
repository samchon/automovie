import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { GraspReach } from "./GraspReach";
import type { IGoal } from "./IGoal";
import type { IRequired } from "./IRequired";
import type { IStages } from "./IStages";
import type { IStroke } from "./IStroke";

/**
 * One search: goal of a turn and a tilt, the tilts, the stroke, the turns, the
 * required measure and the admission.
 */
export type IQuery = (
  goal: IGoal,
  tilts: readonly number[],
  stroke: IStroke | undefined,
  turns: readonly number[],
  required?: IRequired,
  admits?: (wrist: IAutoMovieMotionHumanHand.IWrist) => boolean,
  stages?: IStages,
) => GraspReach;
