import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { subtractContourLoftVector } from "../AutoMovieContourLoftCurves64Data";

/** Tell whether a point list spans a plane rather than a point or a line. */
export function hasArea(points: readonly AutoMovieVector3Tuple[]): boolean {
  if (points.length < 3) return false;
  const origin: AutoMovieVector3Tuple = points[0];
  const endpoint: AutoMovieVector3Tuple | undefined = points.find(
    (p: AutoMovieVector3Tuple): boolean =>
      p.some((x: number, k: number): boolean => x !== origin[k]),
  );
  if (endpoint === undefined) return false;
  const axis: AutoMovieVector3Tuple = subtractContourLoftVector(
    endpoint,
    origin,
  );
  return points.some((p: AutoMovieVector3Tuple): boolean => {
    const q: AutoMovieVector3Tuple = subtractContourLoftVector(
      p,
      origin,
    );
    const normal: AutoMovieVector3Tuple = [
      axis[1] * q[2] - axis[2] * q[1],
      axis[2] * q[0] - axis[0] * q[2],
      axis[0] * q[1] - axis[1] * q[0],
    ];
    return normal.some((x: number): boolean => x !== 0);
  });
}
