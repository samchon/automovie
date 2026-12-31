import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { CurveList } from "./CurveList";
import type { ReportFinding } from "./ReportFinding";
import { gatherParts } from "./gatherParts";
import { holdValue } from "./holdValue";
import { isStill } from "./isStill";
import { joinCurves } from "./joinCurves";

/**
 * Write the place or the attitude of a root, or of a link that came off, over entries that
 * follow each other. One that keeps its value is one piece.
 *
 * @param name What the curve says, for a finding.
 * @returns Number of the curve.
 */
export function writeRootCurve(
  run: readonly IAutoMovieResolvedPieces[],
  curveOf: (entry: IAutoMovieResolvedPieces) => IAutoMovieStagedCurve,
  name: string,
  list: CurveList,
  report: ReportFinding,
): number {
  const curve: IAutoMovieStagedCurve = joinCurves(
    gatherParts(run, curveOf, name, report),
  );
  const { kind, width, times, coefficients } = curve;
  // Constant cubics describe one pass. The next pass and the outgoing
  // side of the final knot can still move the root.
  if (times.length === 2 || curve.terminal || curve.repeats?.rise.some((value) => value !== 0) ||
    !isStill(coefficients, width))
    return list.add(curve);
  return list.add(
    holdValue(
      kind,
      Array.from({ length: width }, (_, index) => coefficients[4 * index]!),
      {
        start: run[0]!.interval.start,
        end: run[run.length - 1]!.interval.end,
      },
    ),
  );
}
