import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross } from "../vectors/vector3";
import { dot } from "../vectors/vector3";
import { length as lengthVector3 } from "../vectors/vector3";
import { scale } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";

/*
 * The height along `n` at which the line through `p` along `n` meets a feature:
 * its plane for three or more points, the segment's line for two, the point's
 * own height for one.
 */
export function prepareHeight(
  feature: readonly IAutoMovieVector3[],
  n: IAutoMovieVector3,
): (p: IAutoMovieVector3) => number {
  const first: IAutoMovieVector3 = feature[0]!;
  let best: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let area: number = 0;
  for (let i: number = 1; i < feature.length; i++)
    for (let j: number = i + 1; j < feature.length; j++) {
      const m: IAutoMovieVector3 = cross(
        subtract(feature[i]!, first),
        subtract(feature[j]!, first),
      );
      if (lengthVector3(m) > area) {
        area = lengthVector3(m);
        best = m;
      }
    }
  const facing: number = dot(best, n);
  if (area > 0 && Math.abs(facing) > 0)
    return (p: IAutoMovieVector3): number =>
      dot(
        best,
        subtract(first, p),
      ) / facing;
  if (feature.length >= 2) {
    // A segment: the point of the segment whose projection is nearest p's.
    let far: IAutoMovieVector3 = first;
    for (const q of feature)
      if (
        lengthVector3(
          subtract(q, first),
        ) >
        lengthVector3(
          subtract(far, first),
        )
      )
        far = q;
    function flat(q: IAutoMovieVector3): IAutoMovieVector3 {
      return subtract(
        q,
        scale(n, dot(q, n)),
      );
    }
    const origin: IAutoMovieVector3 = flat(first);
    const d: IAutoMovieVector3 = subtract(
      flat(far),
      origin,
    );
    const length: number = dot(d, d);
    const low: number = dot(first, n);
    const rise: number = dot(far, n) - low;
    return (p: IAutoMovieVector3): number => {
      const s: number =
        length > 0
          ? Math.max(
              0,
              Math.min(
                1,
                dot(
                  subtract(flat(p), origin),
                  d,
                ) / length,
              ),
            )
          : 0;
      return low + s * rise;
    };
  }
  const alone: number = dot(first, n);
  return (): number => alone;
}
