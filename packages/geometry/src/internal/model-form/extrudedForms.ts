import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { planarCross } from "../planar-intersection/planarCross";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import { FormFailure } from "./FormFailure";
import type { IModelForm } from "./IModelForm";
import { convexCell } from "./convexCell";
import { extrusionRings } from "./extrusionRings";
import { outlinePoints } from "./outlinePoints";

/** The convex prisms of an extrusion. A sliver without a volume takes no space and is left out. */
export function extrudedForms(
  shape: IAutoMovieModelShapeExtrusion,
): IModelForm[] {
  const { depth } = shape;
  if (depth === undefined || depth <= 0)
    throw new RangeError("Extrusion depth must be positive");
  if (shape.course)
    throw new RangeError("An extrusion has either a depth or a course");
  const { outer, holes }: ReturnType<typeof extrusionRings> = extrusionRings(
    shape,
  );
  const region: ReturnType<typeof triangulateRegion> = triangulateRegion(
    outlinePoints(outer),
    (holes ?? []).map(outlinePoints),
    "extrusion",
  );
  if (!region.success) throw new FormFailure("model.extrusion", region.errors);
  const { points, rings, triangles } = region.value;
  const cells: IModelForm[] = [];
  if (rings.length === 1 && points.every((
    p: IAutoMovieVector2,
    i: number,
  ): boolean =>
    planarCross(p, points[(i + 1) % points.length]!, points[(i + 2) % points.length]!) >= 0))
    prism(points);
  else for (let i: number = 0; i < triangles.length; i += 3)
    prism([points[triangles[i]!]!, points[triangles[i + 1]!]!, points[triangles[i + 2]!]!]);
  if (!cells.length)
    throw new RangeError("An extrusion needs an outline that encloses an area");
  return cells;

  function prism(loop: readonly IAutoMovieVector2[]): void {
    const vertices: IAutoMovieVector3[] = [];
    for (const z of [-depth! / 2, depth! / 2])
      for (const { x, y } of loop) vertices.push({ x, y, z });
    const cell: IModelForm | null = convexCell(vertices);
    if (cell !== null) cells.push(cell);
  }
}
