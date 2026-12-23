import type {
  IAutoMovieModelShapeExtrusion, IAutoMovieVector2, IAutoMovieVector3,
} from "@automovie/interface";

import { planarCross } from "../planar-intersection/planarCross";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import type { IModelForm } from "./IModelForm";
import { FormFailure } from "./FormFailure";
import { convexForm } from "./convexForm";
import { extrusionRings } from "./extrusionRings";
import { outlinePoints } from "./outlinePoints";

export function extrudedForms(shape: IAutoMovieModelShapeExtrusion): IModelForm[] {
  if (shape.depth <= 0) throw new RangeError("Extrusion depth must be positive");
  const { outer, holes }: ReturnType<typeof extrusionRings> = extrusionRings(shape);
  const region: ReturnType<typeof triangulateRegion> = triangulateRegion(
    outlinePoints(outer), (holes ?? []).map(outlinePoints), "extrusion",
  );
  if (!region.success) throw new FormFailure("model.extrusion", region.errors);
  const { points, rings, triangles } = region.value;
  if (rings.length === 1 && points.every((p: IAutoMovieVector2, i: number): boolean =>
    planarCross(p, points[(i + 1) % points.length]!, points[(i + 2) % points.length]!) >= 0))
    return [prism(points)];
  const cells: IModelForm[] = [];
  for (let i: number = 0; i < triangles.length; i += 3)
    cells.push(prism([points[triangles[i]!]!, points[triangles[i + 1]!]!, points[triangles[i + 2]!]!]));
  return cells;


  function prism(loop: IAutoMovieVector2[]): IModelForm {
    const vertices: IAutoMovieVector3[] = [];
    for (const z of [-shape.depth / 2, shape.depth / 2])
      for (const { x, y } of loop) vertices.push({ x, y, z });
    return convexForm(vertices);
  }
}
