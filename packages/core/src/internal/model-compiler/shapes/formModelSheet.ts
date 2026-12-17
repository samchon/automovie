import type { IAutoMovieModelShapeSheet } from "@automovie/interface";

import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import { buildPlanarRegionFace } from "../../planar-region/buildPlanarRegionFace";
import type { IModelForm } from "../IModelForm";
import { sampleModelOutline } from "./sampleModelOutline";

/**
 * One flat drawn face, triangulated by Core's ear clipping.
 *
 * @throws {Error} If the outline crosses itself or bounds no area.
 */
export function formModelSheet(shape: IAutoMovieModelShapeSheet): IModelForm {
  const mesh = buildPlanarRegionFace({
    outer: sampleModelOutline(shape.outline),
  });
  if (!mesh.success) throw new Error(readGeometryFailureReason(mesh));
  return {
    solids: [],
    drawn: { type: "mesh", mesh: mesh.value },
    surface: null,
    nested: null,
  };
}
