import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanGestureStroke,
} from "@automovie/interface";

/**
 * The face region a self-touch kind touches: the nose bridge for `pushGlasses`,
 * the hand's temple for `scratchHead`, the asked one otherwise.
 */
export function regionOf(
  kind: IAutoMovieMotionHumanGestureStroke.Kind,
  side: AutoMovieHumanSide,
  asked: AutoMovieHumanoidRegion,
): AutoMovieHumanoidRegion {
  return kind === "pushGlasses"
    ? "noseBridge"
    : kind === "scratchHead"
      ? side === "left"
        ? "templeLeft"
        : "templeRight"
      : asked;
}
