import type { IAutoMovieBlendColumn } from "../../geometry/solid/IAutoMovieBlendColumn";
import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import * as AutoMovieGeometryBinary64Operations from "../../operations/AutoMovieGeometryBinary64Operations";
import { constructionSplitBandMonotone } from "./constructionSplitBandMonotone";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const bracketedBisection = AutoMovieGeometryMath.bracketedBisection;

export function largestConstructionSplitBand(
  column: IAutoMovieBlendColumn,
  from: number,
): number | null {
  if (constructionSplitBandMonotone(column, from)) return from;
  let hi: number = from;
  let lo: number = from / 2;
  while (!constructionSplitBandMonotone(column, lo)) {
    hi = lo;
    lo /= 2;
    if (lo <= 1e-9) return null;
  }
  return bracketedBisection(
    (band: number): boolean => constructionSplitBandMonotone(column, band),
    lo,
    hi,
    (hi - lo) * powBinary64(2, -39.5),
    "lower",
  );
}
