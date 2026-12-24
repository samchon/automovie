import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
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

/**
 * Write what places the root of a body: one placement for each run of entries with one
 * holder.
 *
 * A held root follows the link of the frame that leads its relation, which is the one of
 * both frames that does not lie on the body itself.
 *
 * @param entries The entries of the body, by their begin, each with a place and an
 *   attitude.
 * @param numbers Number of each statement among the written relations.
 */
export function writePlacements(
  staging: IAutoMovieResolvedStaging,
  entries: readonly IAutoMovieResolvedPieces[],
  numbers: Int32Array,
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
    const interval: IAutoMovieMotionInterval = { start: run[0]!.interval.start, end: run[run.length - 1]!.interval.end };
    const write = (kind: "place" | "attitude"): number => {
      const curve: IAutoMovieStagedCurve = joinCurves(gatherParts(run, (entry) => entry[kind]!, `the ${kind} of the root of ${staging.bodies[body]!.id}`, report));
      if (curve.times.length === 2 || !isStill(curve.coefficients, curve.width)) return list.add(curve);
      return list.add(holdValue(kind, Array.from({ length: curve.width }, (_, component) => curve.coefficients[4 * component]!), interval));
    };
    const root = { interval, place: write("place"), attitude: write("attitude") };
    if (holder < 0) return { type: "free", ...root };
    const [a, b] = staging.statements[holder]!.frames;
    const leader: IAutoMovieResolvedFrame = b!.type === "fixed" && b!.body === body ? a! : b!;
    return {
      type: "held", ...root, relation: numbers[holder]!,
      body: leader.type === "fixed" ? leader.body : -1, link: leader.type === "fixed" ? leader.link : -1,
    };
  });
}
