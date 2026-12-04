import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const l: number = Math.hypot(a[0], a[1], a[2]);
  if (l <= 0) throw new Error("A segment axis has no direction");
  return [a[0] / l, a[1] / l, a[2] / l];
}
