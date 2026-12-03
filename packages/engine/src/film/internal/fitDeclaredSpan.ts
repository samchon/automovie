import { IAutoMovieActionCall, IAutoMovieMotion } from "@automovie/interface";

import { AutoMovieEngineMotionTrajectory } from "../../motion/AutoMovieEngineMotionTrajectory";

export function fitDeclaredSpan(
  motion: IAutoMovieMotion,
  duration: IAutoMovieActionCall["duration"],
): IAutoMovieMotion {
  return duration === "auto"
    ? motion
    : AutoMovieEngineMotionTrajectory.timeScaleMotion(
        motion,
        duration / motion.duration,
      );
}
