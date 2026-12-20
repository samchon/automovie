import type { IAutoMovieVector3 } from "@automovie/interface";

export function vectorConstructionViews(
  p: IAutoMovieVector3,
): [number, number, number] {
  return [p.x, p.y, p.z];
}
