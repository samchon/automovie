import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { CurveList } from "./CurveList";
import type { ReportFinding } from "./ReportFinding";
import { gatherParts } from "./gatherParts";
import { holdValue } from "./holdValue";
import { isStill } from "./isStill";
import { joinCurves } from "./joinCurves";

/**
 * Give each coordinate of a body one curve over all its entries, or one value when it
 * never moves.
 *
 * @param entries The entries of the body, by their begin.
 */
export function writeCoordinates(
  { id, rig }: IAutoMovieResolvedBody,
  entries: readonly IAutoMovieResolvedPieces[],
  list: CurveList,
  report: ReportFinding,
): Pick<IAutoMovieStagedBody, "coordinates" | "still"> {
  const still: Float64Array = new Float64Array(rig.coordinates.length);
  const coordinates: Int32Array = Int32Array.from(rig.coordinates, (
    { of, axis },
    index,
  ) => {
    if (!entries.length) return -1;
    const curve: IAutoMovieStagedCurve = joinCurves(gatherParts(
      entries,
      (entry) => entry.coordinates[index] ?? holdValue("scalar", [entry.still[index]!], entry.interval),
      `the coordinate ${axis === null ? of : `${of}.${axis}`} of ${id}`,
      report,
    ));
    if (!isStill(curve.coefficients, 1)) return list.add(curve);
    still[index] = curve.coefficients[0]!;
    return -1;
  });
  return { coordinates, still };
}
