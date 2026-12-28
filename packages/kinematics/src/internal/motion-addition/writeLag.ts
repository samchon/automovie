import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { scalePieces } from "./scalePieces";
import { shiftPieces } from "./shiftPieces";
import { spanPieces } from "./spanPieces";
import { sumPieces } from "./sumPieces";

/** Write by how much a curve was away some seconds ago from where it is, exactly. */
export function writeLag(
  ahead: IAutoMovieStagedCurve,
  delay: number,
  begin: number,
  end: number,
): IAutoMovieStagedCurve {
  const delayed = shiftPieces(ahead, delay);
  const past = spanPieces(delayed, begin, end);
  const present = delayed === ahead ? past : spanPieces(ahead, begin, end);
  return sumPieces(
    [past, scalePieces(present, -1)],
    [begin, end],
  );
}
