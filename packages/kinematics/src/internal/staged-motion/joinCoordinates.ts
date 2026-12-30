import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IJoinedCoordinates } from "./IJoinedCoordinates";
import type { ReportFinding } from "./ReportFinding";
import { gatherParts } from "./gatherParts";
import { holdValue } from "./holdValue";
import { isStill } from "./isStill";
import { joinCurves } from "./joinCurves";
import { standsStill } from "./standsStill";

/**
 * Join what each coordinate of a body does over all its entries to one curve, or to one value
 * when it never moves.
 *
 * @param entries The entries of the body, by their begin.
 */
export function joinCoordinates(
  { id, rig }: IAutoMovieResolvedBody,
  entries: readonly IAutoMovieResolvedPieces[],
  report: ReportFinding,
): IJoinedCoordinates {
  const still: Float64Array = new Float64Array(rig.coordinates.length);
  const curves: readonly (IAutoMovieStagedCurve | null)[] = rig.coordinates.map((
    { of, axis },
    index,
  ) => {
    if (!entries.length) return null;
    if (standsStill(entries, index)) {
      still[index] = entries[0]!.still[index]!;
      return null;
    }
    const curve: IAutoMovieStagedCurve = joinCurves(gatherParts(
      entries,
      (entry) => entry.coordinates[index] ?? holdValue("scalar", [entry.still[index]!], entry.interval),
      `the coordinate ${axis === null ? of : `${of}.${axis}`} of ${id}`,
      report,
    ));
    if (curve.terminal || (curve.repeats && curve.repeats.rise[0] !== 0) ||
      !isStill(curve.coefficients, 1)) return curve;
    still[index] = curve.coefficients[0]!;
    return null;
  });
  return { curves, still };
}
