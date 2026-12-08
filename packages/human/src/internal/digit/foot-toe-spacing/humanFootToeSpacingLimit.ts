import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootToeLines,
} from "@automovie/interface";

import { humanFootGeometrySegmentDistance } from "../../foot/foot-geometry/humanFootGeometrySegmentDistance";
import { humanFootGeometrySoftMin } from "../../foot/foot-geometry/humanFootGeometrySoftMin";

/**
 * The half breadth limited by the neighbours.
 *
 * @param own The toe's own half breadth at this place, mm.
 * @param p The place on the toe's line, left frame.
 * @param neighbours The lines of the toes on either side of it.
 */
export function humanFootToeSpacingLimit(
  own: number,
  p: AutoMovieVector3Tuple,
  neighbours: readonly IAutoMovieHumanFootToeLines.ILine[],
): number {
  let w: number = FILL * own;
  for (const n of neighbours)
    w = humanFootGeometrySoftMin(
      w,
      0.5 * humanFootGeometrySegmentDistance(p, n.head, n.tip) - 0.5 * GAP,
      SOFT,
    );

  return w;
}

/**
 * Least gap between neighbouring toes, mm. Convention.
 */
const GAP: number = 0.6;

/**
 * Softness of the limit, mm. Convention.
 */
const SOFT: number = 0.6;

/**
 * A toe's own breadth over the spacing-limited one, so neighbours meet. Convention.
 */
const FILL: number = 1.3;
