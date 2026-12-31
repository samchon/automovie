import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieRigSiteOnLoose } from "@automovie/interface";

/**
 * Test the points of a loose part that carry something, and that their weights make a mean.
 *
 * @param segments The holder of `points`.
 * @param count How many points the part has.
 */
export function checkPointsOnLoose(
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  points: readonly IAutoMovieRigSiteOnLoose.IPoint[],
  count: number,
): void {
  const seen: Set<number> = new Set<number>();
  points.forEach(({ index }, number: number): void => {
    const place: AutoMovieGeometryRigReadingOperations.ReadingPath = [...segments, "points", number, "index"];
    AutoMovieGeometryRigReadingOperations.checkNumber(report, place, index, {
      least: 0,
      below: count,
      whole: true,
    });
    if (seen.has(index))
      AutoMovieGeometryRigReadingOperations.addFinding(report, { kind: "duplicate", segments: place, value: index, expected: "Each point once", reason: `Point ${index} is named twice.`, fix: "Add up both weights." });
    seen.add(index);
  });
  const total: number = points.reduce(
    (sum: number, { weight }): number => sum + weight,
    0,
  );
  if (Math.abs(total - 1) > AutoMovieGeometryRigReadingOperations.UNIT_TOLERANCE)
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "range", segments: [...segments, "points"], value: total, expected: "Weights that sum to 1", reason: `The weights sum to ${total}.`, fix: "Divide each by their sum.",
      ...(total > 0 ? { remedy: { at: [...segments, "points"], to: points.map((
        point,
      ) => ({ ...point, weight: point.weight / total })), note: "Each weight is read as divided by the sum." } } : {}),
    });
}
