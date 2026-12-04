import type { IAutoMovieHumanTrunkSolution, IAutoMovieHumanTrunkSolver } from "@automovie/interface";

import { converge } from "./converge";
import { replay } from "./replay";

export function solve(
  fixed: IAutoMovieHumanTrunkSolver.IFixed,
): IAutoMovieHumanTrunkSolution {
  if ((fixed.neck === undefined) === (fixed.neckBoundary === undefined))
    throw new Error(
      "Trunk preparation needs exactly one actual neck chain or original boundary",
    );

  return replay(fixed, converge(fixed));
}
