import type {
  IAutoMovieRigLoose,
  IAutoMovieRigSiteOnLoose,
} from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";
import { addFinding } from "./addFinding";
import { checkNumber } from "./checkNumber";
import { checkRotation } from "./checkRotation";

/** Test the points of a loose part that carry a site, that their weights make a mean, and its attitude. */
export function checkSiteOnLoose(
  report: IReadingReport,
  segments: ReadingPath,
  { points, rotation }: IAutoMovieRigSiteOnLoose,
  part: IAutoMovieRigLoose,
): void {
  if (part.type === "joints") {
    addFinding(report, {
      kind: "unsupported",
      segments: [...segments, "id"],
      value: part.id,
      expected: "A loose part made of points",
      reason: `"${part.id}" is a set of joints and has no matter of its own.`,
      fix: "Put the site on a link.",
    });
    return;
  }
  if (rotation !== undefined)
    checkRotation(report, [...segments, "rotation"], rotation);
  const seen: Set<number> = new Set<number>();
  points.forEach(({ index }, number: number): void => {
    const place: ReadingPath = [...segments, "points", number, "index"];
    checkNumber(report, place, index, {
      least: 0,
      below: part.rest.length / 3,
      whole: true,
    });
    if (seen.has(index))
      addFinding(report, { kind: "duplicate", segments: place, value: index, expected: "Each point once", reason: `Point ${index} carries the site twice.`, fix: "Add up both weights." });
    seen.add(index);
  });
  const total: number = points.reduce(
    (sum: number, { weight }): number => sum + weight,
    0,
  );
  if (Math.abs(total - 1) > UNIT_TOLERANCE)
    addFinding(report, {
      kind: "range", segments: [...segments, "points"], value: total, expected: "Weights that sum to 1", reason: `The weights sum to ${total}.`, fix: "Divide each by their sum.",
      ...(total > 0 ? { remedy: { at: [...segments, "points"], to: points.map((
        point,
      ) => ({ ...point, weight: point.weight / total })), note: "Each weight is read as divided by the sum." } } : {}),
    });
}
