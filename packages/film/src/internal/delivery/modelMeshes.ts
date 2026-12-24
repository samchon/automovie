import type { IAutoMovieFilmDeliveryMeshes, IAutoMovieMaterial, IAutoMovieModel } from "@automovie/interface";

/** Read a model at rest as plain meshes over its bones and helpers. The answer is a sentence when a part is no mesh. */
export function modelMeshes(
  model: Pick<IAutoMovieModel, "id" | "parts" | "skeleton" | "materials" | "images">,
): Omit<IAutoMovieFilmDeliveryMeshes, "type"> | string {
  const { id, skeleton, materials, images } = model;
  const meshes: IAutoMovieFilmDeliveryMeshes.IMesh[] = [];
  let rigged: boolean = false;
  for (const part of model.parts) {
    if (part.geometry.type !== "mesh") return `The part "${part.id}" is a primitive. Declare its mesh.`;
    const material: IAutoMovieMaterial | null = materials.find((item): boolean => item.id === part.material) ?? null;
    if (part.material !== null && !material) return `The part "${part.id}" names the absent material "${part.material}".`;
    const { mesh } = part.geometry;
    rigged ||= part.attachedBone !== null || !!mesh.skin;
    meshes.push({ id: part.id, mesh, parent: part.attachedBone, transform: part.transform, material });
  }
  return {
    id, meshes,
    ...(images?.length ? { images } : {}),
    // A bone or helper ignores the scale of its rest frame by its contract.
    ...(rigged && skeleton ? { frames: [...skeleton.bones, ...(skeleton.helpers ?? [])].map(({ bone, parent, rest }) =>
      ({ id: bone, parent, transform: { ...rest, scale: { x: 1, y: 1, z: 1 } } })) } : {}),
  };
}
