import type {
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieProfilePoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import { measurePlanarArea } from "../../planar-area/measurePlanarArea";
import { canonicalRegion } from "../../planar-region/canonicalRegion";
import { mergeConvexPolygons } from "../../planar-region/mergeConvexPolygons";
import { planarExtrusionDepthFailure } from "../../planar-region/planarExtrusionDepthFailure";
import { trianglesOf } from "../../planar-region/trianglesOf";
import type { IModelSolid } from "../IModelSolid";
import { createModelCell } from "./createModelCell";
import { sampleModelOutline } from "./sampleModelOutline";

/**
 * The convex prisms of an outline: one for a convex outline, else one for each
 * convex piece of it.
 *
 * Pieces are the triangles of Core's ear clipping joined by
 * {@link mergeConvexPolygons}. Each prism stands on both sides of the plane, as
 * `extrudeLinearGeom2` of OpenJSCAD `4375468d31`
 * (`operations/extrusions/extrudeLinearGeom2.js`) raises one.
 *
 * @throws {Error} If the depth is not positive, a ring crosses itself or a hole
 *   lies outside the outline.
 */
export function formModelExtrusion(
  shape: IAutoMovieModelShapeExtrusion,
): IModelSolid[] {
  const thin = planarExtrusionDepthFailure(shape.depth);
  if (thin !== null) throw new Error(readGeometryFailureReason(thin));
  const region = canonicalRegion(
    sampleModelOutline(shape.outer),
    (shape.holes ?? []).map(
      (hole: readonly IAutoMovieModelOutlinePoint[]): IAutoMovieProfilePoint[] =>
        sampleModelOutline(hole),
    ),
    "outline",
  );
  if (!region.success) throw new Error(readGeometryFailureReason(region));
  const { points, rings } = region.value;
  if (rings.length === 1 && convex(points))
    return [createModelCell(prism(points, shape.depth))];
  return (
    mergeConvexPolygons(points, trianglesOf(points, rings))
      .map((piece: readonly number[]): IAutoMovieProfilePoint[] =>
        piece.map((index: number): IAutoMovieProfilePoint => points[index]!),
      )
      // Ears on collinear points that joined no neighbour bound no area.
      .filter(
        (piece: readonly IAutoMovieProfilePoint[]): boolean =>
          measurePlanarArea(piece) > 0,
      )
      .map((piece: readonly IAutoMovieProfilePoint[]): IModelSolid =>
        createModelCell(prism(piece, shape.depth)),
      )
  );
}

/** Whether a simple counterclockwise ring never turns clockwise. */
function convex(points: readonly IAutoMovieProfilePoint[]): boolean {
  const count: number = points.length;
  return points.every((a: IAutoMovieProfilePoint, i: number): boolean => {
    const b: IAutoMovieProfilePoint = points[(i + 1) % count]!;
    const c: IAutoMovieProfilePoint = points[(i + 2) % count]!;
    return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) >= 0;
  });
}

function prism(
  outline: readonly IAutoMovieProfilePoint[],
  depth: number,
): IAutoMovieVector3[] {
  return [-depth / 2, depth / 2].flatMap((z: number): IAutoMovieVector3[] =>
    outline.map(
      ({ x, y }: IAutoMovieProfilePoint): IAutoMovieVector3 => ({ x, y, z }),
    ),
  );
}
