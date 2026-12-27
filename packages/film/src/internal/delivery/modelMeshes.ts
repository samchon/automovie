import {
  AutoMovieGeometryBicubicAtlasOperations,
  AutoMovieGeometryPrimitiveMeshingOperations,
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieFilmDeliveryMeshes,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";

/** Read a model at rest as plain meshes over the links of its rig. A primitive or an atlas gives the mesh that is drawn for it. */
export function modelMeshes(
  model: Pick<IAutoMovieModel, "id" | "parts" | "rig" | "materials" | "images">,
): Omit<IAutoMovieFilmDeliveryMeshes, "type"> & { lacks: string[] } {
  const { id, rig, materials, images } = model;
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
    id,
    meshes,
    lacks,
    ...(images?.length ? { images } : {}),
    ...(rigged && rig ? { frames: framesOf(rig) } : {}),
  };
}

/** The links of a rig at rest, each in the one that it hangs on. */
function framesOf(
  skinRig: IAutoMovieSkinRig,
): NonNullable<IAutoMovieFilmDeliveryMeshes["frames"]> {
  const { rig: { links }, rest: { frames } } = AutoMovieGeometryRigPoseOperations.prepareRigPoser(
    skinRig,
  );
  const placed: readonly IAutoMovieRigidTransform[] = links.map((_, link) => ({
    position: AutoMovieGeometryRigPoseOperations.linkPlace(frames, link),
    rotation: AutoMovieGeometryRigPoseOperations.linkTurn(frames, link),
  }));
  return links.map(({ id, parent }, link) => {
    const { position, rotation }: IAutoMovieRigidTransform = parent < 0
      ? placed[link]!
      : AutoMovieGeometryRigidTransform.prepareRelative(placed[parent]!)(
          placed[link]!,
        );
    return {
      id,
      parent: parent < 0 ? null : links[parent]!.id,
      transform: {
        translation: position,
        rotation,
        scale: { x: 1, y: 1, z: 1 },
      },
    };
  });
}
