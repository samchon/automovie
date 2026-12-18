import type {
  IAutoMovieModelShapeSweep,
  IAutoMovieSweepSurface,
} from "@automovie/interface";

import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import { compileSweep } from "../../mesh-sweep/compileSweep";
import { meshSweep } from "../../mesh-sweep/meshSweep";
import type { IModelForm } from "../IModelForm";

/** Sections along a spine, drawn only; stations are read on the same sweep. */
export function formModelSweep(shape: IAutoMovieModelShapeSweep): IModelForm {
  const mesh = meshSweep(shape);
  if (!mesh.success) throw new Error(readGeometryFailureReason(mesh));
  let surface: IAutoMovieSweepSurface | undefined;
  return {
    solids: [],
    drawn: { type: "mesh", mesh: mesh.value },
    surface: (): IAutoMovieSweepSurface =>
      (surface ??= compileSweep(shape.sweep)),
    nested: null,
  };
}
