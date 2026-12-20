import type {
  IAutoMovieModelOutlinePoint, IAutoMovieModelShapeExtrusion, IAutoMovieProfilePoint, IAutoMovieVector3,
} from "@automovie/interface";

import { planarCross } from "../planar-intersection/planarCross";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import type { IModelForm } from "./IModelForm";
import { FormFailure } from "./FormFailure";
import { convexForm } from "./convexForm";
import { ellipsePoints } from "./ellipsePoints";

export function extrudedForms(shape: IAutoMovieModelShapeExtrusion): IModelForm[] {
  if (!(shape.depth > 0)) throw new RangeError("Extrusion depth must be positive");
  const region: ReturnType<typeof triangulateRegion> = triangulateRegion(
    ring(shape.outer), (shape.holes ?? []).map(ring), "extrusion",
  );
  if (!region.success) throw new FormFailure("model.extrusion", region.errors);
  const { points, rings, triangles } = region.value;
  if (rings.length === 1 && points.every((p: IAutoMovieProfilePoint, i: number): boolean =>
    planarCross(p, points[(i + 1) % points.length]!, points[(i + 2) % points.length]!) >= 0))
    return [prism(points)];
  const cells: IModelForm[] = [];
  for (let i: number = 0; i < triangles.length; i += 3)
    cells.push(prism([points[triangles[i]!]!, points[triangles[i + 1]!]!, points[triangles[i + 2]!]!]));
  return cells;

  function ring(items: readonly IAutoMovieModelOutlinePoint[]): IAutoMovieProfilePoint[] {
    return items.flatMap((item: IAutoMovieModelOutlinePoint): IAutoMovieProfilePoint[] => {
      if ("center" in item) return ellipsePoints(item);
      if ("x" in item) return [item];
      throw new RangeError("Resolve the outline anchor before extrusion");
    });
  }

  function prism(loop: IAutoMovieProfilePoint[]): IModelForm {
    const vertices: IAutoMovieVector3[] = [];
    for (const z of [-shape.depth / 2, shape.depth / 2])
      for (const { x, y } of loop) vertices.push({ x, y, z });
    return convexForm(vertices);
  }
}
