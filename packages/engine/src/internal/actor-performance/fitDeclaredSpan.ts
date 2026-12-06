import { IAutoMovieActionCall, IAutoMovieMotion } from "@automovie/interface";
import { scaleMotionClipTime } from "../motion-trajectory/root-motion/scaleMotionClipTime";


export function fitDeclaredSpan(
  motion: IAutoMovieMotion,
  duration: IAutoMovieActionCall["duration"],
): IAutoMovieMotion {
  return duration === "auto"
    ? motion
    : scaleMotionClipTime(
        motion,
        duration / motion.duration,
      );
}
