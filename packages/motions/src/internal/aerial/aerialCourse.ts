import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanFlightCourse,
} from "@automovie/interface";

/**
 * The course of a standing jump: straight up and back, or from the ground under
 * the body to the spot.
 */
export function aerialCourse(
  props: { apex: number; to?: IAutoMovieMotionFrameTarget },
): IAutoMovieMotionHumanFlightCourse {
  return {
    type: "course",
    apex: props.apex,
    ...(props.to === undefined ? {} : { start: "support", end: props.to }),
  };
}
