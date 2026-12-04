import type { IAutoMovieHumanFootPrior, IAutoMovieHumanFootToeBreadth } from "@automovie/interface";
import { AutoMovieHumanFootGeometry } from "../../../generation/AutoMovieHumanFootGeometry";
import { AutoMovieHumanFootPrior } from "../../../generation/AutoMovieHumanFootPrior";

export function of(
  breadth: IAutoMovieHumanFootToeBreadth.IBreadth,
  index: number,
): number {
  const t: IAutoMovieHumanFootPrior.IToe =
    AutoMovieHumanFootPrior.PRIOR.toes[index]!;
  function closes(s: number): boolean {
    return Math.sqrt(0.5 * breadth.half(s) * 2 * breadth.shape(s) * t.depth) >=
    breadth.length - s;
  }

  return AutoMovieHumanFootGeometry.root(
    closes,
    0.3 * breadth.length,
    breadth.length - 1,
    breadth.length - 1,
  );
}
