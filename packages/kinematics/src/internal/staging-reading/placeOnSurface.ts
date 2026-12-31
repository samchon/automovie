import {
  AutoMovieGeometryPlanarGeometry,
  AutoMovieGeometryRigReadingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
  IAutoMovieSurfacePlace,
} from "@automovie/interface";

import { placeOnBall } from "./placeOnBall";
import { placeOnBoxFace } from "./placeOnBoxFace";
import { placeOnLine } from "./placeOnLine";
import { placeOnRound } from "./placeOnRound";

/**
 * Find a place on the surface of a site, in the site's frame. The distance of the site from
 * its surface is kept, so 0 and 0 are the site itself.
 *
 * @returns `null` with the fault in the report.
 */
export function placeOnSurface(
  layout: AutoMovieGeometryRigReadingOperations.IRigLayout,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  site: IAutoMovieRigSite,
  { along, across = 0 }: IAutoMovieSurfacePlace,
): IAutoMovieRigidTransform | null {
  const { surface } = site;
  if (along === 0 && across === 0) return AutoMovieGeometryRigReadingOperations.IDENTITY;
  if (surface.type === "line")
    return placeOnLine(report, [...segments, "along"], surface, along);
  if (surface.type === "patch") {
    if (
      AutoMovieGeometryPlanarGeometry.placeInRing({ x: along, y: across }, surface.outline.map((
      { x, z },
    ) => ({ x, y: z }))) >= 0
    )
      return { position: { x: along, y: 0, z: across }, rotation: AutoMovieGeometryRigReadingOperations.IDENTITY.rotation };
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "range",
      segments,
      value: [along, across],
      expected: "A place inside the outline of the patch",
      reason: `The place lies outside the surface of "${site.id}".`,
      fix: "Take a place on the patch.",
      feasible: {
        kind: "range",
        minimum: Math.min(...surface.outline.map(({ x }): number => x)),
        maximum: Math.max(...surface.outline.map(({ x }): number => x)),
        unit: "m",
      },
    });
    return null;
  }
  if (surface.type === "solid" && site.on.type === "link") {
    const { link, index } = layout.names.solids.get(surface.solid)!;
    const solid = layout.rig.links[link]!.solids[index]!;
    if (solid.kind === "box")
      return placeOnBoxFace(report, segments, site.on.frame, solid, along, across);
    if (solid.kind === "sphere")
      return placeOnBall(report, segments, site.on.frame, solid, along, across);
    if (solid.kind === "cylinder" || solid.kind === "capsule")
      return placeOnRound(report, segments, site.on.frame, solid, along, across);
  }
  AutoMovieGeometryRigReadingOperations.addFinding(report, {
    kind: "unsupported",
    segments,
    value: [along, across],
    expected: "A site on a line, a patch, a box, a ball, a cylinder or a capsule",
    reason: surface.type === "point"
      ? `"${site.id}" is a single point.`
      : "A way over this solid has no form that unrolls.",
    fix: "State the place as an offset from the site.",
  });
  return null;
}
