import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { scalarPieces } from "./scalarPieces";

/** A number that does not change between two seconds, as one piece. */
export function constantPieces(
  value: number,
  begin: number,
  end: number,
): IAutoMovieStagedCurve {
  return scalarPieces([begin, end], [value, 0, 0, 0]);
}
