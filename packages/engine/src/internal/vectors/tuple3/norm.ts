import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function norm(a: Readonly<AutoMovieVector3Tuple>): number {
  return Math.hypot(a[0], a[1], a[2]);
}
