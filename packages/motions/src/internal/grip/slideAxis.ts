import type {
  IAutoMovieMotionHumanGripSlide,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The axis a free part slides along, in its target's frame. */
export function slideAxis(
  slide: Pick<IAutoMovieMotionHumanGripSlide, "along">,
): IAutoMovieVector3 {
  return slide.along === "normal" ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
}
