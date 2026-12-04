import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const n: number = Math.hypot(a[0], a[1], a[2]);
  if (n <= 0) throw new Error("Zero direction in an arm frame");
  return [a[0] / n, a[1] / n, a[2] / n];
}
