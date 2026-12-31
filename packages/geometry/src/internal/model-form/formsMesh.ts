import type { IAutoMovieMesh } from "@automovie/interface";

import { mergeMeshes } from "../mesh-building/mergeMeshes";
import { transformMesh } from "../mesh-building/transformMesh";
import { tessellateToMesh } from "../primitive-meshing/tessellateToMesh";
import type { IModelForm } from "./IModelForm";

/** One rigid mesh of all the forms of an element at rest, in element space. */
export function formsMesh(
  forms: readonly IModelForm[],
  readMembers?: (meshes: readonly IAutoMovieMesh[]) => void,
): IAutoMovieMesh {
  const members = forms.map((
    { geometry, frame }: IModelForm,
  ): IAutoMovieMesh => {
    if (geometry.type !== "primitive" && geometry.type !== "mesh")
      throw new RangeError("Only a primitive or a mesh can be copied");
    return transformMesh(geometry.type === "mesh" ? { ...geometry.mesh, skin: null } : tessellateToMesh(geometry.shape),
      { translation: frame.translation, rotation: frame.rotation });
  });
  const mesh = mergeMeshes(members);
  readMembers?.(members);
  return mesh;
}
