import type { IAutoMovieConstructionWidth } from "@automovie/interface";

export function tracedConstructionWidths(
  width: IAutoMovieConstructionWidth,
): boolean {
  return (
    width.type === "fold" ||
    width.type === "curvature" ||
    (width.type === "chords" && width.clock === "phase")
  );
}
