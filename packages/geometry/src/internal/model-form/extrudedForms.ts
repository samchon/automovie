import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { planarCross } from "../planar-intersection/planarCross";
import { triangulatePlanarParts } from "../planar-region/triangulatePlanarParts";
import { FormFailure } from "./FormFailure";
import type { IModelForm } from "./IModelForm";
import { convexCell } from "./convexCell";
import { extrusionRings } from "./extrusionRings";
import { outlinePoints } from "./outlinePoints";

/**
 * The convex prisms of an extrusion. A sliver without a volume takes no space and is left out.
 *
 * @param tell Hears of an outline that crosses itself or a hole, whose parts are then extruded.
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
  const cells: IModelForm[] = [];
  for (const { points, rings, triangles } of region.value)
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
