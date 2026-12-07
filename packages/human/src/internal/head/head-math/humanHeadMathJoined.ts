import type { IAutoMovieHumanHeadJet } from "@automovie/interface";

import { humanSeamQuintic } from "../../seam/seam/humanSeamQuintic";

/**
 * A contour piece between two landmarks' heights `a` and `b`, joined to its
 * neighbours with the jets their owners give: the quintic Hermite span, C2 at
 * both ends, held at the ends' values beyond them.
 */
export function humanHeadMathJoined(
  lo: IAutoMovieHumanHeadJet,
  hi: IAutoMovieHumanHeadJet,
  a: number,
  b: number,
  y: number,
): number {
  return humanSeamQuintic(
    [[lo.value], [lo.slope], [lo.curvature]],
    [[hi.value], [hi.slope], [hi.curvature]],
    b - a,
    (y - a) / (b - a),
  )[0]!;
}
