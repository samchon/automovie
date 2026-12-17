import type {
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieProfilePoint,
} from "@automovie/interface";

import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import { extrudePlanarRegion } from "../../planar-region/extrudePlanarRegion";
import type { IModelForm } from "../IModelForm";
import { sampleModelOutline } from "./sampleModelOutline";

/**
 * An extrusion as one drawn surface without cells, for a part that another part
 * weighs and collides for.
 *
 * The surface is Core's extrusion of a region with holes, whose caps are flat and
 * whole where {@link formModelExtrusion} would draw a wall between two cells.
 *
 * @throws {Error} If the depth is not positive, a ring crosses itself or a hole
 *   lies outside the outline.
 */
export function drawModelExtrusion(
  shape: IAutoMovieModelShapeExtrusion,
): IModelForm {
  const mesh = extrudePlanarRegion({
    outer: sampleModelOutline(shape.outer),
    holes: (shape.holes ?? []).map(
      (hole: readonly IAutoMovieModelOutlinePoint[]): IAutoMovieProfilePoint[] =>
        sampleModelOutline(hole),
    ),
    depth: shape.depth,
  });
  if (!mesh.success) throw new Error(readGeometryFailureReason(mesh));
  return {
    solids: [],
    drawn: { type: "mesh", mesh: mesh.value },
    surface: null,
    nested: null,
  };
}
