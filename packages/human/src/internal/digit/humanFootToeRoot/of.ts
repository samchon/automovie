import type { AutoMovieVector3Tuple, IAutoMovieHumanFootToeBreadth, IAutoMovieHumanFootToeRoot } from "@automovie/interface";
import { AutoMovieHumanSeamUnion } from "../../../lofting/AutoMovieHumanSeamUnion";
import { AutoMovieHumanFootGeometry } from "../../../generation/AutoMovieHumanFootGeometry";

export function of(
  breadth: IAutoMovieHumanFootToeBreadth.IBreadth,
  clefts: readonly AutoMovieVector3Tuple[],
  depth: IAutoMovieHumanFootToeRoot.OfDepth,
  cap: number,
): number {
  const parting: number = Math.max(
    ...clefts.map((c: AutoMovieVector3Tuple): number =>
      AutoMovieHumanFootGeometry.dot(AutoMovieHumanFootGeometry.sub(c, breadth.head), breadth.tangent),
    ),
  );
  const first: number =
    parting +
    AutoMovieHumanSeamUnion.width(depth(parting), breadth.half(parting));

  return Math.min(first, cap - OWN);
}

/*
 * Least length of a toe's own sections before its cap, mm: the tip's three rings and one shaft step.
 */
const OWN: number = 3;
