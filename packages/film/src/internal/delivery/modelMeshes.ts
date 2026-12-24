import {
  AutoMovieGeometryBicubicAtlasOperations,
  AutoMovieGeometryPrimitiveMeshingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieFilmDeliveryMeshes,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
} from "@automovie/interface";

/** Read a model at rest as plain meshes over its bones and helpers. A primitive or an atlas gives the mesh that is drawn for it. */
export function modelMeshes(
  model: Pick<IAutoMovieModel, "id" | "parts" | "skeleton" | "materials" | "images">,
): Omit<IAutoMovieFilmDeliveryMeshes, "type"> & { lacks: string[] } {
  const { id, skeleton, materials, images } = model;
  const meshes: IAutoMovieFilmDeliveryMeshes.IMesh[] = [];
  const lacks: string[] = [];
  let rigged: boolean = false;
  for (const part of model.parts) {
    const material: IAutoMovieMaterial | null = materials.find((
      item,
    ): boolean => item.id === part.material) ??
      null;
    if (part.material !== null && !material)
      lacks.push(`The part "${part.id}" names the absent material "${part.material}".`);
    let mesh: IAutoMovieMesh;
    if (part.geometry.type === "mesh") mesh = part.geometry.mesh;
    else if (part.geometry.type === "primitive")
      mesh = AutoMovieGeometryPrimitiveMeshingOperations.tessellateToMesh(
        part.geometry.shape,
      );
    else {
      const drawn: ReturnType<
        typeof AutoMovieGeometryBicubicAtlasOperations.realizeBicubicAtlas64
      > = AutoMovieGeometryBicubicAtlasOperations.realizeBicubicAtlas64(
        part.geometry,
      );
      if (!drawn.success)
        for (const { reason } of drawn.errors)
          lacks.push(`The part "${part.id}" is not drawn whole: ${reason}`);
      if (drawn.value === null) continue;
      mesh = drawn.value.mesh;
    }
    rigged ||= part.attachedBone !== null ||
      (mesh.skin !== null && !mesh.skin.binds);
    meshes.push({
      id: part.id,
      mesh,
      parent: part.attachedBone,
      transform: part.transform,
      material,
    });
  }
  return {
    id, meshes, lacks,
    ...(images?.length ? { images } : {}),
    // A bone or helper ignores the scale of its rest frame by its contract.
    ...(rigged && skeleton ? { frames: [...skeleton.bones, ...(skeleton.helpers ?? [])].map((
      { bone, parent, rest },
    ) =>
      ({ id: bone, parent, transform: { ...rest, scale: { x: 1, y: 1, z: 1 } } })) } : {}),
  };
}
