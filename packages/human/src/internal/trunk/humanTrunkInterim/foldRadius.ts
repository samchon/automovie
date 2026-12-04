import type { IAutoMovieHumanTrunkSolution } from "@automovie/interface";
import { AutoMovieHumanTrunkInguinalFold } from "../../../generation/AutoMovieHumanTrunkInguinalFold";
import { AutoMovieHumanTrunkRows } from "../../../generation/AutoMovieHumanTrunkRows";

export function foldRadius(solution: IAutoMovieHumanTrunkSolution): number {
  return AutoMovieHumanTrunkInguinalFold.softness(
    solution.pitch,
    AutoMovieHumanTrunkRows.MAX_GAP,
  );
}
