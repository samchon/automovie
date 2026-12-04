import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function scaled(
  point: Readonly<AutoMovieVector3Tuple>,
  scale: number,
): AutoMovieVector3Tuple {
  return [point[0] * scale, point[1] * scale, point[2] * scale];
}
