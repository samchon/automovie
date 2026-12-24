import type {
  IAutoMovieRigLoose,
  IAutoMovieRigSiteOnLoose,
} from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { checkPointsOnLoose } from "./checkPointsOnLoose";
import { checkRotation } from "./checkRotation";

/** Test the points of a loose part that carry a site, and its attitude. */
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
  checkPointsOnLoose(report, segments, points, part.rest.length / 3);
}
