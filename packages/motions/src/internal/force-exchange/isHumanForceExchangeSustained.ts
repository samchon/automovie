import type {
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanSustainedForce,
} from "@automovie/interface";

/**
 * Whether a force is a sustained one.
 */
export function isHumanForceExchangeSustained(
  f: IAutoMovieMotionHumanForce,
): f is IAutoMovieMotionHumanSustainedForce {
  return f.kind === "sustained";
}
