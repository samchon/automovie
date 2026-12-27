import type {
  IAutoMovieModelEdge,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { orient2d } from "../binary64/orient2d";
import { triangulatePlanarParts } from "../planar-region/triangulatePlanarParts";
import { FormFailure } from "./FormFailure";
import type { IModelForm } from "./IModelForm";
import { extrusionRings } from "./extrusionRings";
import { mergeConvexPolygons } from "./mergeConvexPolygons";
import { outlinePoints } from "./outlinePoints";
import { prismCell } from "./prismCell";
import { rimmedCells } from "./rimmedCells";
import { roundedPrism } from "./roundedPrism";

/**
 * The convex prisms of an extrusion. A sliver without a volume takes no space and is left out.
 * Where the edge is rounded, a convex outline stays one cell, and any other has one for each side
 * beside the prisms of what lies within them.
 *
 * @param tell Hears of an outline that crosses itself or a hole, whose parts are then extruded, and
 *   of an edge that has no room to round off.
 */
export function extrudedForms(
  shape: IAutoMovieModelShapeExtrusion,
  tell?: (field: string, reason: string) => void,
): IModelForm[] {
  const { depth } = shape;
  if (depth === undefined || depth <= 0)
    throw new RangeError("Extrusion depth must be positive");
  if (shape.course)
    throw new RangeError("An extrusion has either a depth or a course");
  const { outer, holes }: ReturnType<typeof extrusionRings> = extrusionRings(
    shape,
  );
  const region: ReturnType<typeof triangulatePlanarParts> = triangulatePlanarParts(
    outlinePoints(outer),
    (holes ?? []).map(outlinePoints),
    "extrusion",
  );
  if (!region.success) {
    if (!region.value.length)
      throw new FormFailure("model.extrusion", region.errors);
    const { path, reason } = region.errors[0]!;
    tell?.(path.includes("holes") ? "holes" : "outer", reason);
  }
  const edge: IAutoMovieModelEdge | undefined = shape.edge && shape.edge.radius > 0 && 2 * shape.edge.radius < depth
    ? shape.edge
    : undefined;
  if (shape.edge && !edge)
    tell?.("edge", "The radius of an edge is above 0 and less than half of the depth. The edges stay sharp.");
  const cells: IModelForm[] = [];
  for (const { points, rings, triangles } of region.value) {
    const convex: boolean = rings.length === 1 && points.every((
      p: IAutoMovieVector2,
      i: number,
    ): boolean => {
      const q: IAutoMovieVector2 = points[(i + 1) % points.length]!;
      const r: IAutoMovieVector2 = points[(i + 2) % points.length]!;
      const sign: number = orient2d(p.x, p.y, q.x, q.y, r.x, r.y);
      return (
        sign > 0 ||
        (sign === 0 &&
          (q.x - p.x) * (r.x - q.x) + (q.y - p.y) * (r.y - q.y) > 0)
      );
    });
    if (convex) {
      keep(edge ? roundedPrism(points, depth, edge) : prismCell(points, depth));
      continue;
    }
    const rimmed: readonly IModelForm[] | null = edge
      ? rimmedCells(
          rings.map(({ start, count }) => points.slice(start, start + count)),
          depth,
          edge,
        )
      : null;
    if (rimmed) cells.push(...rimmed);
    else {
      if (edge)
        tell?.("edge", "A side of this outline is too short, or two of them are too close, for the radius of its edge. The edges stay sharp.");
      for (const loop of mergeConvexPolygons(points, triangles))
        keep(prismCell(loop, depth));
    }
  }
  if (!cells.length)
    throw new RangeError("An extrusion needs an outline that encloses an area");
  return cells;

  function keep(cell: IModelForm | null): void {
    if (cell !== null) cells.push(cell);
  }
}
