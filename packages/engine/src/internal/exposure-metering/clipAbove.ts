import type { IAutoMovieVector3 } from "@automovie/interface";
import { add } from "../vectors/vector3/add";
import { dot } from "../vectors/vector3/dot";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";

/*
 * Clip a polygon, given as vectors from the point, to the half-space where
 * `dot(v, normal) >= 0` (Sutherland and Hodgman 1974, "Reentrant polygon
 * clipping", CACM).
 */
export function clipAbove(
  polygon: readonly IAutoMovieVector3[],
  normal: IAutoMovieVector3,
): IAutoMovieVector3[] {
  const output: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < polygon.length; ++i) {
    const current: IAutoMovieVector3 = polygon[i]!;
    const next: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
    const here: number = dot(current, normal);
    const there: number = dot(next, normal);
    if (here >= 0) output.push(current);
    if (here >= 0 !== there >= 0) {
      const t: number = here / (here - there);
      output.push(
        add(
          current,
          scale(
            subtract(next, current),
            t,
          ),
        ),
      );
    }
  }
  return output;
}
