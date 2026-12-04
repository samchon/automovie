import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function unit(v: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const n: number = Math.hypot(...v);
  return [v[0] / n, v[1] / n, v[2] / n];
}
