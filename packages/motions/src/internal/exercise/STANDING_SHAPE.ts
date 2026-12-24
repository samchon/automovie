import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

import { bothKnees } from "./shapes/bothKnees";
import { hanging } from "./shapes/hanging";

type Shape = IAutoMovieMotionHumanPose.IBodyShape;

/** Standing with straight arms at the sides. */
export const STANDING_SHAPE: Shape = {
  pitch: 0,
  joints: { ...bothKnees(0), ...hanging(0) },
};
