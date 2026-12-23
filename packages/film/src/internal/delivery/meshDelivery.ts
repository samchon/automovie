import type {
  AutoMovieExportFeature, IAutoMovieFilmDeliveryMeshes, IAutoMovieFilmDeliveryPlan, IAutoMovieMeshMorphTarget,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IMeshPaths } from "./IMeshPaths";

/**
 * List every static resource of meshes at rest, and the features they carry.
 * The answer is a sentence when the meshes cannot be delivered.
 */
export function meshDelivery(
  input: Omit<IAutoMovieFilmDeliveryMeshes, "type">,
  paths: IMeshPaths = { base: [input.id, "meshes", input.id], frame: "frame", mesh: "mesh" },
): { resources: IAutoMovieFilmDeliveryPlan.IResource[]; features: ReadonlySet<AutoMovieExportFeature> } | string {
  const { base } = paths;
  const { meshes, frames = [], images = [] } = input;
  const resources: IAutoMovieFilmDeliveryPlan.IResource[] = [];
  const features: Set<AutoMovieExportFeature> = new Set(["geometry", "hierarchy"]);
  const held: Map<string, string | null> = new Map(frames.map(({ id, parent = null }) => [id, parent]));
  const names: Set<string> = new Set(meshes.map(({ id }): string => id));
  if (!input.id || names.has("") || names.size !== meshes.length) return "The object and each mesh need a name of their own.";
  function node(path: string[], transform: IAutoMovieTransform | null, parent: string | null): void {
    if (transform)
      for (const property of ["translation", "rotation", "scale"] as const) {
        const { x, y, z } = transform[property];
        resources.push({ type: "node", path, property,
          value: property === "rotation" ? [x, y, z, transform.rotation.w] : [x, y, z] });
      }
    if (parent !== null) resources.push({ type: "node", path, property: "parent", value: parent });
  }
  if (held.has("") || held.size !== frames.length) return "Each frame needs a name of its own.";
  for (const { id, parent = null, transform } of frames) {
    let above: string | null | undefined = parent;
    for (let steps: number = 0; typeof above === "string" && steps < held.size; ++steps) above = held.get(above);
    if (above !== null) return `The parents of the frame "${id}" are absent or form a ring.`;
    node([...base, paths.frame, id], transform, parent);
  }
  const materials: Map<string, string> = new Map();
  for (const { id, mesh, transform = null, parent = null, material = null } of meshes) {
    const path: string[] = [...base, paths.mesh, id];
    if (parent !== null && !held.has(parent)) return `The mesh "${id}" hangs on the absent frame "${parent}".`;
    if (mesh.contact || mesh.skin?.strain || mesh.skin?.correctives)
      return `The mesh "${id}" needs an evaluated pose for its correction.`;
    node(path, transform, parent);
    resources.push({ type: "geometry", path, property: "attributes/POSITION", value: mesh.positions });
    if (mesh.normals) resources.push({ type: "geometry", path, property: "attributes/NORMAL", value: mesh.normals });
    if (mesh.uvs) resources.push({ type: "geometry", path, property: "attributes/TEXCOORD_0", value: mesh.uvs });
    if (mesh.colors) resources.push({ type: "geometry", path, property: "attributes/COLOR_0", value: mesh.colors });
    if (mesh.indices) resources.push({ type: "geometry", path, property: "indices", value: mesh.indices });
    for (const skin of [mesh.skin, mesh.partSkin]) {
      if (!skin) continue;
      if (skin === mesh.skin && mesh.skin.rollHelpers?.length) return `The mesh "${id}" needs an evaluated pose for its roll helpers.`;
      const absent: string | undefined = skin.joints.find((joint): boolean => !(skin === mesh.skin ? held : names).has(joint));
      if (absent !== undefined) return `The skin of the mesh "${id}" names the absent joint "${absent}".`;
      features.add("skin").add("influences");
      if (skin.method === "dual-quaternion") features.add("dual-quaternion");
      const target: string[] = [...path, skin === mesh.skin ? "skin" : "part-skin"];
      resources.push({ type: "skin", path: target, property: "joints", value: JSON.stringify(skin.joints) },
        { type: "skin", path: target, property: "method", value: skin.method ?? "linear" },
        { type: "skin", path: target, property: "influences", value: String(skin.boneIndices.length / (mesh.positions.length / 3)) },
        { type: "skin", path: target, property: "indices", value: Array.from(skin.boneIndices) },
        { type: "skin", path: target, property: "attributes/WEIGHTS", value: Array.from(skin.weights) });
      if ("binds" in skin) resources.push({ type: "skin", path: target, property: "binds", value: JSON.stringify(skin.binds) });
    }
    for (const target of mesh.targets ?? []) {
      features.add("morph");
      morph([...path, "target", target.name], target);
    }
    if (!material) continue;
    features.add("material");
    const record: string = JSON.stringify(material);
    if ((materials.get(material.id) ?? record) !== record) return `Two materials share the name "${material.id}".`;
    materials.set(material.id, record);
    resources.push({ type: "geometry", path, property: "material", value: material.id });
  }
  for (const [id, value] of materials)
    resources.push({ type: "material", path: [...base, "material", id], property: "record", value });
  for (const { id, mimeType, data } of images) {
    features.add("texture");
    const path: string[] = [...base, "image", id];
    resources.push({ type: "image", path, property: "mimeType", value: mimeType }, { type: "image", path, property: "data", value: data });
  }
  return { resources, features };

  function morph(path: string[], target: IAutoMovieMeshMorphTarget): void {
    const { indices, positions, normals, driver } = target;
    if (indices) resources.push({ type: "morph", path, property: "indices", value: Array.from(indices) });
    resources.push({ type: "morph", path, property: "attributes/POSITION", value: Array.from(positions) });
    if (normals) resources.push({ type: "morph", path, property: "attributes/NORMAL", value: Array.from(normals) });
    if (!driver) return;
    features.add("driver");
    resources.push({ type: "morph", path, property: "driver", value: JSON.stringify(driver) });
  }
}
