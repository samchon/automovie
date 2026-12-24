import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";

import type { ICurvePart } from "./ICurvePart";
import type { ReportFinding } from "./ReportFinding";
import { equalNumbers } from "./equalNumbers";

/**
 * List what one value or root does over the entries of a body that follow each other.
 *
 * Neighbours that state the same curve are one part, so a movement that runs on through a
 * change of the holder is written as it is. Otherwise a curve that reaches into the entry
 * of a neighbour states a second movement there, which is refused.
 *
 * @param name What the curves say, for a finding.
 */
export function gatherParts(
  entries: readonly IAutoMovieResolvedPieces[],
  curveOf: (entry: IAutoMovieResolvedPieces) => IAutoMovieStagedCurve,
  name: string,
  report: ReportFinding,
): readonly ICurvePart[] {
  const parts: ICurvePart[] = [];
  for (const entry of entries) {
    const curve: IAutoMovieStagedCurve = curveOf(entry);
    const before: ICurvePart | undefined = parts[parts.length - 1];
    if (before && equalNumbers(before.curve.times, curve.times) && equalNumbers(before.curve.coefficients, curve.coefficients)) parts[parts.length - 1] = { curve, interval: { start: before.interval.start, end: entry.interval.end } };
    else parts.push({ curve, interval: entry.interval });
  }
  parts.forEach(({ interval: { start, end }, curve: { times } }, index) => {
    const [first, last] = [times[0]!, times[times.length - 1]!];
    if ((index === 0 || first >= start) && (index === parts.length - 1 || last <= end)) return;
    report({
      kind: "conflict", segments: ["bodies", entries[0]!.body], value: [first, last],
      expected: `A curve of ${name} inside ${start} to ${end} s`,
      reason: `The curve of ${name} from ${start} to ${end} s covers ${first} to ${last} s, where another curve is stated.`,
      fix: "Cut the curve where the next one begins.",
    });
  });
  return parts;
}
