import {
  AutoMovieGeometryPlanarIntersectionOperations,
  AutoMovieGeometryRigReadingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Test the surface of a site.
 *
 * @param link Number of the site's link in the declared rig, -1 for none.
 */
export function checkSurface(
  { rig, names }: AutoMovieGeometryRigReadingOperations.IRigLayout,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  surface: IAutoMovieRigSurface,
  link: number,
): void {
  if (surface.type === "patch") {
    const failure: string | null = AutoMovieGeometryPlanarIntersectionOperations.planarRingFailure(
      surface.outline.map(({ x, z }) => ({ x, y: z })),
      "outline",
    );
    if (failure !== null)
      refuse([...segments, "outline"], surface.outline.length, "An outline with an area that does not meet itself", `${failure}.`, "List the corners once around.");
  }
  if (surface.type === "line") {
    const { points, closed, radius } = surface;
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "radius"], radius, {
      least: 0,
      unit: "m",
    });
    if (points.length < 2)
      refuse([...segments, "points"], points.length, "Two points at least", `The line has ${points.length} points.`, "Add the other end, or state a point.");
    points.forEach((point, index: number): void => {
      const before: IAutoMovieVector3 | undefined = points[index - 1] ?? (closed ? points[points.length - 1] : undefined);
      if (
        before && points.length > 1 && before.x === point.x && before.y === point.y && before.z === point.z
      )
        refuse([...segments, "points", index], [point.x, point.y, point.z], "Another place than the point before", "The line stands still here.", "Remove one of both points.");
    });
  }
  if (surface.type !== "solid") return;
  const solid: AutoMovieGeometryRigReadingOperations.IRigSolidPlace | undefined = names.solids.get(
    surface.solid,
  );
  if (link >= 0 && solid?.link !== link)
    AutoMovieGeometryRigReadingOperations.refuseName(report, [...segments, "solid"], surface.solid, "a solid of the site's own link", rig.links[link]!.solids.map((
      { id },
    ): string => id));

  function refuse(
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
    value: number | readonly number[],
    expected: string,
    reason: string,
    fix: string,
  ): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "range",
      segments: place,
      value,
      expected,
      reason,
      fix,
    });
  }
}
