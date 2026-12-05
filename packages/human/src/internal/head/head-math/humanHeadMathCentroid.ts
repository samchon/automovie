import type { IAutoMovieHumanHeadMath } from "@automovie/interface";

import { humanHeadMathMean } from "./humanHeadMathMean";

/** Mean of a loop's points. */
export function humanHeadMathCentroid(
  loop: readonly IAutoMovieHumanHeadMath.P2[],
): IAutoMovieHumanHeadMath.P2 {
  return [
    humanHeadMathMean(loop.map((p: IAutoMovieHumanHeadMath.P2): number => p[0])),
    humanHeadMathMean(loop.map((p: IAutoMovieHumanHeadMath.P2): number => p[1])),
  ];
}
