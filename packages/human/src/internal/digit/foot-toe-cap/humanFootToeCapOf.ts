import type {
  IAutoMovieHumanFootPrior,
  IAutoMovieHumanFootToeBreadth,
} from "@automovie/interface";

import { humanFootGeometryRoot } from "../../foot/foot-geometry/humanFootGeometryRoot";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";

/**
 * The cap's length along a toe's line, mm.
 *
 * @param breadth The toe's line and breadth.
 * @param index Which toe, 0 for the hallux.
 */
export function humanFootToeCapOf(
  breadth: IAutoMovieHumanFootToeBreadth.IBreadth,
  index: number,
): number {
  const t: IAutoMovieHumanFootPrior.IToe =
    HUMAN_FOOT_PRIOR_PRIOR.toes[index]!;
  function closes(s: number): boolean {
    return Math.sqrt(0.5 * breadth.half(s) * 2 * breadth.shape(s) * t.depth) >=
    breadth.length - s;
  }

  // The apex itself bounds the search. For a positive section the radius
  // exceeds the remaining length there even on a very short digit.
  const cap: number = humanFootGeometryRoot(
    closes,
    0.3 * breadth.length,
    breadth.length,
    breadth.length,
  );
  if (!(cap > 0 && cap < breadth.length))
    throw new Error("Toe cap needs a positive shaft and a distal closure");
  return cap;
}
