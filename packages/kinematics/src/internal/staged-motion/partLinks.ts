import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPartedPieces,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ReportFinding } from "./ReportFinding";
import { curveValue } from "./curveValue";
import { holdValue } from "./holdValue";

/**
 * Cut the entries of a body where a link comes off, so that in each entry a link is off all
 * the time or not at all.
 *
 * Both sides of a cut have the same curves. A link is off for good: where a later entry
 * says nothing of it, it stays where it was last, and that is told.
 *
 * @param entries The entries of the body, by their begin, without an overlap.
 */
export function partLinks(
  id: string,
  entries: readonly IAutoMovieResolvedPieces[],
  report: ReportFinding,
): readonly IAutoMovieResolvedPieces[] {
  if (!entries.some(({ parted }) => parted?.length)) return entries;
  const off: Map<number, IAutoMovieResolvedPartedPieces> = new Map();
  return entries.flatMap((entry) => {
    const { start, end } = entry.interval;
    const own: readonly IAutoMovieResolvedPartedPieces[] = entry.parted ?? [];
    const begins: readonly number[] = own.map(({ place }) => place.times[0]!);
    const cuts: readonly number[] = Array.from(
      new Set([start, ...begins.filter((one) => one > start && one < end)]),
    ).sort((a, b) => a - b);
    return cuts.map((from, index): IAutoMovieResolvedPieces => {
      const interval: IAutoMovieMotionInterval = {
        start: from,
        end: cuts[index + 1] ?? end,
      };
      const here: readonly IAutoMovieResolvedPartedPieces[] = own.filter(
        (_, order) => begins[order]! <= from,
      );
      for (const [link, last] of off)
        if (!here.some((one) => one.link === link)) {
          report({
            kind: "missing",
            segments: ["bodies", entry.body],
            value: [from, interval.end],
            expected: `Curves of the link ${link} of ${id} from ${from} to ${interval.end} s`,
            reason: `The link ${link} of ${id} came off before, and nothing states it from ${from} to ${interval.end} s, so it stays where it was last.`,
            fix: "State a link that came off to the end of its body.",
          });
          const hold = (curve: IAutoMovieStagedCurve): IAutoMovieStagedCurve =>
            holdValue(curve.kind, curveValue(curve, from, "left"), interval);
          off.set(link, {
            link,
            place: hold(last.place),
            attitude: hold(last.attitude),
          });
        }
      for (const one of here) off.set(one.link, one);
      const { parted: _, ...rest } = entry;
      return {
        ...rest,
        interval,
        ...(off.size > 0 && { parted: Array.from(off.values()) }),
      };
    });
  });
}
