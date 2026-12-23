import type { IAutoMovieFilmDeliveryPlan, IAutoMovieMesh, IAutoMovieModelPart, IAutoMovieTransform } from "@automovie/interface";

// @todo `IAutoMovieFilmDeliveryPlan.IRequest` names a kind of subject. Once it
// takes a mesh with an optional skin, morph targets, material and parent, that
// one object replaces this function for a rest model.
export function staticDelivery(
  entryId: string, parts: readonly Readonly<IAutoMovieModelPart>[],
): IAutoMovieFilmDeliveryPlan.IResource[] | null {
  const resources: IAutoMovieFilmDeliveryPlan.IResource[] = [];
  for (const part of parts) {
    if (part.geometry.type !== "mesh" || part.material !== null || part.attachedBone !== null) return null;
    const path: string[] = [entryId, "model", entryId, "part", part.id];
    const transform: IAutoMovieTransform | null = part.transform;
    if (transform)
      for (const property of ["translation", "rotation", "scale"] as const) {
        const { x, y, z } = transform[property];
        resources.push({ type: "node", path, property,
          value: property === "rotation" ? [x, y, z, transform.rotation.w] : [x, y, z] });
      }
    const mesh: IAutoMovieMesh = part.geometry.mesh;
    if (mesh.skin || mesh.partSkin || mesh.targets?.length) return null;
    resources.push({ type: "geometry", path, property: "attributes/POSITION", value: mesh.positions });
    if (mesh.normals) resources.push({ type: "geometry", path, property: "attributes/NORMAL", value: mesh.normals });
    if (mesh.uvs) resources.push({ type: "geometry", path, property: "attributes/TEXCOORD_0", value: mesh.uvs });
    if (mesh.colors) resources.push({ type: "geometry", path, property: "attributes/COLOR_0", value: mesh.colors });
    if (mesh.indices) resources.push({ type: "geometry", path, property: "indices", value: mesh.indices });
  }
  return resources;
}
