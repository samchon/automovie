import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootToeBreadth,
  IAutoMovieHumanFootToeRoot,
} from "@automovie/interface";

import { humanSeamUnionWidth } from "../../seam/seam-union/humanSeamUnionWidth";

/**
 * The first section's length along a toe's line, mm.
 *
 * @param breadth The toe's line and breadth.
 * @param clefts The toe's clefts, left frame.
 * @param depth The toe's half depth at a length along its line, mm.
 * @param cap The toe's cap length.
 */
export function humanFootToeRootOf(
  breadth: IAutoMovieHumanFootToeBreadth.IBreadth,
  clefts: readonly AutoMovieVector3Tuple[],
  depth: IAutoMovieHumanFootToeRoot.OfDepth,
  cap: number,
): number {
  const parting: number = Math.max(
    ...clefts.map((c: AutoMovieVector3Tuple): number =>
      AutoMovieEngineSolidVector.dot(AutoMovieEngineSolidVector.sub(c, breadth.head), breadth.tangent),
    ),
  );
  const first: number =
    parting +
    humanSeamUnionWidth(depth(parting), breadth.half(parting));

  return Math.min(first, cap - OWN);
}

/**
 * Least length of a toe's own sections before its cap, mm: the tip's three rings and one shaft step.
 */
const OWN: number = 3;
