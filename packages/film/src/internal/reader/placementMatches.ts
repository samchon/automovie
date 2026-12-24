import type {
  IAutoMovieEnvironment,
  IAutoMovieMotionPlacement,
} from "@automovie/interface";

export function placementMatches(
  placement: Pick<IAutoMovieEnvironment.IPlacement, "path" | "iterations">,
  source: IAutoMovieMotionPlacement | null,
): boolean {
  return source !== null && source.path.length === placement.path.length &&
    source.path.every((part, i): boolean => part === placement.path[i]) &&
    source.iterations.length === placement.iterations.length &&
    source.iterations.every((index, i): boolean => index === placement.iterations[i]);
}
