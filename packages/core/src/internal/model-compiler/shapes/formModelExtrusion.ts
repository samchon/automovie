import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieProfilePoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import { canonicalRegion } from "../../planar-region/canonicalRegion";
import { planarExtrusionDepthFailure } from "../../planar-region/planarExtrusionDepthFailure";
import { trianglesOf } from "../../planar-region/trianglesOf";
import type { IModelSolid } from "../IModelSolid";
import { createModelCell } from "./createModelCell";

/**
 * The convex prisms of an outline: one for a convex outline, else one for each
 * triangle of Core's ear clipping.
 */
export function formModelExtrusion(
  shape: IAutoMovieModelShapeExtrusion,
): IModelSolid[] {
  const thin = planarExtrusionDepthFailure(shape.depth);
  if (thin !== null) throw new Error(readGeometryFailureReason(thin));
  const region = canonicalRegion(shape.outer, shape.holes ?? [], "outline");
  if (!region.success) throw new Error(readGeometryFailureReason(region));
  const { points, rings } = region.value;
  if (rings.length === 1 && convex(points))
    return [createModelCell(prism(points, shape.depth))];
  const triangles: number[] = trianglesOf(points, rings);
  const solids: IModelSolid[] = [];
  for (let i: number = 0; i < triangles.length; i += 3) {
    const corners: IAutoMovieProfilePoint[] = [0, 1, 2].map(
      (k: number): IAutoMovieProfilePoint => points[triangles[i + k]!]!,
    );
    // Ears on collinear points bound no area.
    if (turn(corners[0]!, corners[1]!, corners[2]!) > 0)
      solids.push(createModelCell(prism(corners, shape.depth)));
  }
  return solids;
}

/** Whether a simple counterclockwise ring never turns clockwise. */
function convex(points: readonly IAutoMovieProfilePoint[]): boolean {
  const count: number = points.length;
  return points.every(
    (point: IAutoMovieProfilePoint, i: number): boolean =>
      turn(point, points[(i + 1) % count]!, points[(i + 2) % count]!) >= 0,
  );
}

/** Twice the signed area of a triangle. */
function turn(
  a: IAutoMovieProfilePoint,
  b: IAutoMovieProfilePoint,
  c: IAutoMovieProfilePoint,
): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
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
