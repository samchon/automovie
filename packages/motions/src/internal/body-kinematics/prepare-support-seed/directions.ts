import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICap } from "./ICap";
import { SPHERE_ROUNDOFF } from "./SPHERE_ROUNDOFF";

/**
 * The directions nearest the original on one cap's circle, and where two caps'
 * circles meet.
 */
export function directions(
  toward: IAutoMovieVector3,
  caps: readonly ICap[],
): IAutoMovieVector3[] {
  const out: IAutoMovieVector3[] = [];
  for (const [i, a] of caps.entries()) {
    const pole: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      toward,
      a.normal,
      -AutoMovieEngineVector3.dot(toward, a.normal),
    );
    if (AutoMovieEngineVector3.length(pole) > SPHERE_ROUNDOFF)
      out.push(
        AutoMovieEngineVector3.addScaled(
          AutoMovieEngineVector3.scale(a.normal, a.limit),
          AutoMovieEngineVector3.normalize(pole),
          Math.sqrt(Math.max(0, 1 - a.limit * a.limit)),
        ),
      );
    for (let j: number = i + 1; j < caps.length; ++j) {
      const b: ICap = caps[j]!;
      const dot: number = AutoMovieEngineVector3.dot(a.normal, b.normal);
      const determinant: number = 1 - dot * dot;
      if (determinant <= SPHERE_ROUNDOFF) continue;
      const line: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(
          a.normal,
          (a.limit - dot * b.limit) / determinant,
        ),
        AutoMovieEngineVector3.scale(
          b.normal,
          (b.limit - dot * a.limit) / determinant,
        ),
      );
      const lengthSq: number = AutoMovieEngineVector3.dot(line, line);
      if (lengthSq > 1 + SPHERE_ROUNDOFF) continue;
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.cross(a.normal, b.normal),
      );
      const acrossRadius: number = Math.sqrt(Math.max(0, 1 - lengthSq));
      out.push(
        AutoMovieEngineVector3.addScaled(line, across, acrossRadius),
        AutoMovieEngineVector3.addScaled(line, across, -acrossRadius),
      );
    }
  }
  return out;
}
