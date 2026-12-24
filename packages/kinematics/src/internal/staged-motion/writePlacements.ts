import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagedPlacement,
} from "@automovie/interface";

import type { CurveList } from "./CurveList";
import type { ReportFinding } from "./ReportFinding";
import { gatherParts } from "./gatherParts";
import { holdValue } from "./holdValue";
import { isStill } from "./isStill";
import { joinCurves } from "./joinCurves";
import { leadingLink } from "./leadingLink";

/**
 * Write what places the root of a body: one placement for each run of entries with one
 * holder.
 *
 * A held root follows the link of the frame that leads its relation, which is the one of
 * both frames that does not lie on the body itself. Where the named holder is no link of
 * another body that is there all that time, the root is placed in the world.
 *
 * @param entries The entries of the body, by their begin, each with a place and an
 *   attitude.
 * @param numbers Number of each statement among the written relations.
 * @param exists The times in which each body exists.
 */
export function writePlacements(
  staging: IAutoMovieResolvedStaging,
  entries: readonly IAutoMovieResolvedPieces[],
  numbers: Int32Array,
  exists: readonly (readonly IAutoMovieMotionInterval[])[],
  list: CurveList,
  report: ReportFinding,
): readonly IAutoMovieStagedPlacement[] {
  const runs: IAutoMovieResolvedPieces[][] = [];
  for (const entry of entries) {
    const run: IAutoMovieResolvedPieces[] | undefined = runs[runs.length - 1];
    if (run && run[0]!.holder === entry.holder) run.push(entry);
    else runs.push([entry]);
  }
  return runs.map((run): IAutoMovieStagedPlacement => {
    const { body, holder } = run[0]!;
    const interval: IAutoMovieMotionInterval = {
      start: run[0]!.interval.start,
      end: run[run.length - 1]!.interval.end,
    };
    const write = (kind: "place" | "attitude"): number => {
      const curve: IAutoMovieStagedCurve = joinCurves(
        gatherParts(
          run,
          (entry) => entry[kind]!,
          `the ${kind} of the root of ${staging.bodies[body]!.id}`,
          report,
        ),
      );
      if (curve.times.length === 2 || !isStill(curve.coefficients, curve.width))
        return list.add(curve);
      return list.add(
        holdValue(
          kind,
          Array.from(
            { length: curve.width },
            (_, component) => curve.coefficients[4 * component]!,
          ),
          interval,
        ),
      );
    };
    const root = {
      interval,
      place: write("place"),
      attitude: write("attitude"),
    };
    if (!((numbers[holder] ?? -1) >= 0)) return { type: "free", ...root };
    const leader: ReturnType<typeof leadingLink> = leadingLink(
      staging,
      holder,
      body,
    );
    const there: boolean = leader.body >= 0 && leader.body !== body && exists[leader.body]!.some((
      one,
    ) => one.start <= interval.start && one.end >= interval.end);
    return there
      ? { type: "held", ...root, relation: numbers[holder]!, ...leader }
      : { type: "free", ...root };
  });
}
