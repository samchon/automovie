import type { IAutoMovieMesh } from "@automovie/interface";

import { finishFormMesh } from "../form-geometry/finishFormMesh";
import { FormFailure } from "../model-form/FormFailure";
import type { IModelForm } from "../model-form/IModelForm";
import { identity } from "../rigid-transforms/transform/identity";

/** Branch and leaf drawings share vertices at their own seams, never across coincident attachments. */
export function plantForm(mesh: IAutoMovieMesh): IModelForm {
  const result = finishFormMesh(mesh);
  if (!result.success) throw new FormFailure("model.plant", result.errors);
  const frame = identity();
  return { frame, geometry: { type: "mesh", mesh }, volume: 0,
    centroid: frame.translation, unit: frame.translation, inertiaRotation: frame.rotation };
}
