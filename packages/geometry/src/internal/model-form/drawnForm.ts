import type { IAutoMovieMesh } from "@automovie/interface";

import { identity } from "../rigid-transforms/transform/identity";
import type { IModelForm } from "./IModelForm";

/** A drawn surface in element space, without mass or collider. */
export function drawnForm(mesh: IAutoMovieMesh): IModelForm {
  const frame = identity();
  return {
    frame,
    geometry: { type: "mesh", mesh },
    volume: 0,
    centroid: frame.translation,
    unit: frame.translation,
    inertiaRotation: frame.rotation,
  };
}
