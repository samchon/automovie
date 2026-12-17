import type { IAutoMovieModelShapeSheet } from "@automovie/interface";

import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import { buildPlanarRegionFace } from "../../planar-region/buildPlanarRegionFace";
import type { IModelForm } from "../IModelForm";
import { sampleModelOutline } from "./sampleModelOutline";

/**
 * One flat drawn face with its openings, triangulated by Core's ear clipping.
 *
 * @throws {Error} If an outline crosses itself or the face bounds no area.
 */
export function formModelSheet(shape: IAutoMovieModelShapeSheet): IModelForm {
  const mesh = buildPlanarRegionFace({
    outer: sampleModelOutline(shape.outline),
    holes: (shape.holes ?? []).map((hole) => sampleModelOutline(hole)),
  });
  if (!mesh.success) throw new Error(readGeometryFailureReason(mesh));
  return {
    solids: [],
    drawn: { type: "mesh", mesh: mesh.value },
    surface: null,
    nested: null,
  };
}
