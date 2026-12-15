import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootToeLines,
} from "@automovie/interface";

import { humanFootToeSpacingLimit } from "../../../internal/digit/foot-toe-spacing/humanFootToeSpacingLimit";

/**
 * The spacing between neighbouring toes: they touch. A toe's own breadth,
 * times {@link FILL} so it reaches its neighbours, is capped by a soft minimum
 * at half the distance to a neighbour's line less half the gap
 * ({@link GAP}), so two toes that would cross meet in a seam of the least
 * gap instead.
 */
export namespace AutoMovieHumanFootToeSpacing {
  /**
   * The half breadth limited by the neighbours.
   *
   * @param own The toe's own half breadth at this place, mm.
   * @param p The place on the toe's line, left frame.
   * @param neighbours The lines of the toes on either side of it.
   */
  export function limit(
    own: number,
    p: AutoMovieVector3Tuple,
    neighbours: readonly IAutoMovieHumanFootToeLines.ILine[],
  ): number {
    return humanFootToeSpacingLimit(own, p, neighbours);
  }
}
