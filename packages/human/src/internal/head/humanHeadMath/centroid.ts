import type { IAutoMovieHumanHeadMath } from "@automovie/interface";

import { mean } from "./mean";

export function centroid(
  loop: readonly IAutoMovieHumanHeadMath.P2[],
): IAutoMovieHumanHeadMath.P2 {
  return [
    mean(loop.map((p: IAutoMovieHumanHeadMath.P2): number => p[0])),
    mean(loop.map((p: IAutoMovieHumanHeadMath.P2): number => p[1])),
  ];
}
