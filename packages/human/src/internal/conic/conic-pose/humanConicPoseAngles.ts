import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** The turn angle at each interior centre, radians, as the engine reads it: `atan2(|a x b|, a . b)` of the neighbouring unit directions. */
export function humanConicPoseAngles(
  centres: readonly AutoMovieVector3Tuple[],
): number[] {
  const directions: AutoMovieVector3Tuple[] = centres
    .slice(1)
    .map((p: AutoMovieVector3Tuple, i: number): AutoMovieVector3Tuple => {
      const d: AutoMovieVector3Tuple = [
        p[0] - centres[i]![0],
        p[1] - centres[i]![1],
        p[2] - centres[i]![2],
      ];
      const l: number = Math.hypot(d[0], d[1], d[2]);
      return [d[0] / l, d[1] / l, d[2] / l];
    });
  return directions
    .slice(1)
    .map((b: AutoMovieVector3Tuple, i: number): number => {
      const a: AutoMovieVector3Tuple = directions[i]!;
      const n: AutoMovieVector3Tuple = [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
      ];
      return Math.atan2(
        Math.hypot(n[0], n[1], n[2]),
        a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
      );
    });
}
