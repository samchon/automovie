import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { IBodyCurves } from "./IBodyCurves";
import type { ReportFinding } from "./ReportFinding";
import { writtenCurves } from "./writtenCurves";

/**
 * The curves of a body of a written motion over an interval in which one thing holds it,
 * or `null` with the fault in the report.
 */
export function heldCurves(
  motion: IAutoMovieStagedMotion,
  body: number,
  { start, end }: IAutoMovieMotionInterval,
  report: ReportFinding,
): IBodyCurves | null {
  const { id, placements } = motion.bodies[body]!;
  const begun = placements.filter(
    ({ interval }) => interval.start <= start && interval.end >= start,
  );
  const placement = begun[begun.length - 1];
  if (placement && placement.interval.end >= end)
    return writtenCurves(motion, body, placement);
  const second: number = placement ? placement.interval.end : start;
  const goesOn: boolean = placement !== undefined &&
    placements.some((
    { interval },
  ) => interval.start === second);
  report({
    kind: goesOn ? "conflict" : "missing",
    segments: ["movement", "motion", "bodies", body, "placements"],
    value: second,
    expected: `One placement of ${id} from ${start} to ${end} s`,
    reason: goesOn
      ? `What holds ${id} changes at ${second} s, inside the interval.`
      : `${id} has no place from ${second} s on.`,
    fix: goesOn
      ? "Cut the interval at that second."
      : "Ask only for the time in which the body exists.",
  });
  return null;
}
