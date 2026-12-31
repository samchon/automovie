import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigLoose,
  IAutoMovieRigSiteOnLoose,
} from "@automovie/interface";

import { checkPointsOnLoose } from "./checkPointsOnLoose";

/** Test the points of a loose part that carry a site, and its attitude. */
export function checkSiteOnLoose(
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  { points, rotation }: IAutoMovieRigSiteOnLoose,
  part: IAutoMovieRigLoose,
): void {
  if (part.type === "joints") {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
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
    AutoMovieGeometryRigReadingOperations.checkRotation(report, [...segments, "rotation"], rotation);
  checkPointsOnLoose(report, segments, points, part.rest.length / 3);
}
