import type { AutoMovieVector3Tuple, IAutoMovieHumanFootPrior, IAutoMovieHumanFootToeLines } from "@automovie/interface";
import { AutoMovieHumanFootGeometry } from "../../../generation/AutoMovieHumanFootGeometry";
import { AutoMovieHumanFootPrior } from "../../../generation/AutoMovieHumanFootPrior";

export function of(
  lines: readonly IAutoMovieHumanFootToeLines.ILine[],
): AutoMovieVector3Tuple[][] {
  return AutoMovieHumanFootPrior.PRIOR.toes.map(
    (
      t: IAutoMovieHumanFootPrior.IToe,
      k: number,
    ): AutoMovieVector3Tuple[] => {
      const head: AutoMovieVector3Tuple = lines[k]!.head;
      const tip: AutoMovieVector3Tuple = lines[k]!.tip;

      return [
        head,
        ...t.joints.map(
          (f: number): AutoMovieVector3Tuple => AutoMovieHumanFootGeometry.lerp(head, tip, f),
        ),
        tip,
      ];
    },
  );
}
