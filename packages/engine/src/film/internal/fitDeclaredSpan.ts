import { IAutoMovieActionCall, IAutoMovieMotion } from "@automovie/interface";
import { timeScaleMotion } from "../../motion/internal/timeScaleMotion";

export function fitDeclaredSpan(
  motion: IAutoMovieMotion,
  duration: IAutoMovieActionCall["duration"],
): IAutoMovieMotion {
  return duration === "auto"
    ? motion
    : timeScaleMotion(motion, duration / motion.duration);
}
