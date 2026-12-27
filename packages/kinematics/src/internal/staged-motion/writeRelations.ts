import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagedRelation,
} from "@automovie/interface";

import type { CurveList } from "./CurveList";
import type { IPreparedRelations } from "./IPreparedRelations";
import type { InstantList } from "./InstantList";
import type { ReportFinding } from "./ReportFinding";

/**
 * Write each relation that comes before the motion ends, with its time and who leads in it.
 *
 * A stated share of which no key ever comes is told and keeps the value of its first key.
 */
export function writeRelations(
  staging: IAutoMovieResolvedStaging,
  { never, written }: IPreparedRelations,
  list: CurveList,
  instants: InstantList,
  report: ReportFinding,
): readonly IAutoMovieStagedRelation[] {
  for (const number of never)
    report({
      kind: "missing", segments: ["statements", number, "lead", "keys"], value: null, expected: "A key whose moment comes",
      reason: "The share is stated as a curve, and none of its keys has a second, so it keeps the value of the first one.", fix: "State the share at a moment that comes, or as a number.",
    });
  return written.map(
    ({ statement, interval, lead }): IAutoMovieStagedRelation => {
      const { address, frames } = staging.statements[statement]!;
      return {
        statement: address,
        interval,
        a: instants.number(frames[0]!),
        b: instants.number(frames[1]!),
        lead: lead === null ? -1 : list.add(lead),
      };
    },
  );
}
