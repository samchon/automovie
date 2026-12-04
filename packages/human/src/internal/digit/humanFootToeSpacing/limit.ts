import type { AutoMovieVector3Tuple, IAutoMovieHumanFootToeLines } from "@automovie/interface";
import { AutoMovieHumanFootGeometry } from "../../../generation/AutoMovieHumanFootGeometry";

export function limit(
  own: number,
  p: AutoMovieVector3Tuple,
  neighbours: readonly IAutoMovieHumanFootToeLines.ILine[],
): number {
  let w: number = FILL * own;
  for (const n of neighbours)
    w = AutoMovieHumanFootGeometry.softMin(
      w,
      0.5 * AutoMovieHumanFootGeometry.segmentDistance(p, n.head, n.tip) - 0.5 * GAP,
      SOFT,
    );

  return w;
}

/*
 * Least gap between neighbouring toes, mm. Convention.
 */
const GAP: number = 0.6;

/*
 * Softness of the limit, mm. Convention.
 */
const SOFT: number = 0.6;

/*
 * A toe's own breadth over the spacing-limited one, so neighbours meet. Convention.
 */
const FILL: number = 1.3;
