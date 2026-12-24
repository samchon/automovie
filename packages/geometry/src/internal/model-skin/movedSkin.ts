import type { IAutoMovieTransform } from "@automovie/interface";

import { transformMesh } from "../mesh-building/transformMesh";
import type { IModelForm } from "../model-form/IModelForm";
import { meshForm } from "../model-form/meshForm";
import { compose } from "../rigid-transforms/transform/compose";

/**
 * Move a skin together with the parts that it follows.
 *
 * Its vertices are stated in the model and follow the change of each part since the
 * bind, so the vertices and the binds move and the frame of the skin stays.
 */
export function movedSkin(
  form: IModelForm,
  transform: IAutoMovieTransform,
): IModelForm {
  const { geometry } = form;
  if (geometry.type !== "mesh" || !geometry.mesh.skin?.binds) return form;
  const { skin } = geometry.mesh;
  const mesh = transformMesh({ ...geometry.mesh, skin: null }, transform);
  mesh.skin =
    { ...skin, binds: geometry.mesh.skin.binds.map((bind) => compose(transform, bind)) };
  return meshForm({ type: "mesh", mesh }, false);
}
