import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanEffectorHead,
} from "@automovie/interface";

/**
 * The surface region each head point names.
 */
export function resolveHumanHeadTargetRegion(
  point: NonNullable<IAutoMovieMotionHumanEffectorHead["point"]>,
): AutoMovieHumanoidRegion {
  return point === "back" ? "headBack" : point;
}
