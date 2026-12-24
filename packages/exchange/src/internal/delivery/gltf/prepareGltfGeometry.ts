import {
  AutoMovieGeometryPrimitiveMeshingOperations,
  AutoMovieGeometryRenderInventoryOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieExportObservation,
  IAutoMovieGeometry,
  IAutoMovieMesh,
  IAutoMovieMeshPartSkin,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";
import { detachShapeMesh } from "../shape/detachShapeMesh";
import type { IGltfBuffer } from "./IGltfBuffer";
import type { IGltfGeometry } from "./IGltfGeometry";
import type { IGltfStream } from "./IGltfStream";
import type { IGltfUvSet } from "./IGltfUvSet";
import { planGltfAttribute } from "./planGltfAttribute";
import { planGltfInfluences } from "./planGltfInfluences";
import { planGltfMorphs } from "./planGltfMorphs";
import { prepareGltfNormals } from "./prepareGltfNormals";

/** Realize shared local streams once, before material-specific tangent frames. */
export function prepareGltfGeometry(
  buffer: IGltfBuffer,
  geometry: IAutoMovieGeometry,
  slots: number,
  address: string,
): IGltfGeometry | IAutoMovieExportError {
  const result: ReturnType<typeof AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometryResult> =
    AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometryResult(geometry);
  if (!result.success || !result.value.complete)
    return refuse("The surface could not be tessellated completely.");
  // A prepared template's public getters would box its views and retire them
  // for every other reader of the same model, Render's upload included.
  const mesh: IAutoMovieMesh = detachShapeMesh(
    result.value.mesh,
    AutoMovieGeometryRenderInventoryOperations.readPreparedMeshBuffers(
      result.value.mesh,
    ),
  );
  if (mesh.skin && mesh.partSkin)
    return refuse("The part cannot use skeletal and part skinning together.");
  const attributes: Record<string, number> = {};
  const evidence: IAutoMovieExportObservation[] = [];
  let indices: number | undefined;
  const count: number = mesh.positions.length / 3;
  if (mesh.reliefWeights) {
    const relief: ArrayLike<number> = mesh.reliefWeights;
    if (relief.length !== count)
      return refuse("Relief requires a finite nonnegative slope factor per vertex.");
    for (let i: number = 0; i < count; ++i)
      if (relief[i]! < 0)
        return refuse("Relief requires a finite nonnegative slope factor per vertex.");
  }
  if (
    mesh.contact &&
    (!mesh.skin ||
    mesh.contact.vertexRegions.length !== count)
  )
    return refuse("Contact requires a skeletal skin and matching per-vertex region slots.");
  if (mesh.indices === null && count % 3 !== 0)
    return refuse("The unindexed mesh has a partial triangle.");
  const position: number | IAutoMovieExportError =
    planGltfAttribute(
      buffer,
      "POSITION",
      mesh.positions,
      count,
      address,
      evidence,
    );
  if (typeof position !== "number") return position;
  attributes.POSITION = position;
  const stream: IGltfStream = buffer.streams.at(-1)!;
  const positions: ArrayLike<number> = stream.values;
  if (!(positions instanceof
    Float32Array))
    return refuse("A position stream is required.");
  if (mesh.indices) {
    const index: number | IAutoMovieExportError = planGltfAttribute(
      buffer,
      "indices",
      mesh.indices,
      count,
      address,
      evidence,
    );
    if (typeof index !== "number") return index;
    indices = index;
  }
  const uvs: Map<number, IGltfUvSet> = new Map();
  for (const [set, source] of [mesh.uvs, ...(mesh.moreUvs ?? [])].entries()) {
    if (!source) continue;
    const accessor: number | IAutoMovieExportError = planGltfAttribute(
      buffer,
      `TEXCOORD_${set}`,
      source,
      count,
      address,
      evidence,
    );
    if (typeof accessor !== "number") return accessor;
    const packed: ArrayLike<number> = buffer.streams.at(-1)!.values;
    if (!(packed instanceof Float32Array)) return refuse("A FLOAT texture coordinate stream is required.");
    uvs.set(set, { accessor, source, packed });
  }
  if (mesh.colors) {
    const color: number | IAutoMovieExportError = planGltfAttribute(
      buffer,
      "COLOR_0",
      mesh.colors,
      count,
      address,
      evidence,
    );
    if (typeof color !== "number") return color;
    attributes.COLOR_0 = color;
  }
  if (positions.length > (buffer.limit - buffer.length) / 4)
    return exportError("capacity", address, count, "Space for the vertex normals",
      "Normal vectors exceed the remaining output limit.", "Increase the limit or narrow the selection.");
  const normals: Float32Array | null = prepareGltfNormals(mesh, positions);
  if (!normals)
    return refuse("A referenced normal has no finite direction after realization.");
  const normal: number | IAutoMovieExportError = planGltfAttribute(
    buffer,
    "NORMAL",
    normals,
    count,
    address,
    evidence,
    mesh.normals ?? normals,
  );
  if (typeof normal !== "number") return normal;
  attributes.NORMAL = normal;
  const skin: IAutoMovieMeshSkin | IAutoMovieMeshPartSkin | undefined = mesh.skin ??
    mesh.partSkin;
  const influences: ReturnType<typeof planGltfInfluences> | undefined = skin
    ? planGltfInfluences(buffer, attributes, skin, count, slots, address)
    : undefined;
  if (influences && "domain" in influences) return influences;
  const morphs: ReturnType<typeof planGltfMorphs> | undefined = mesh.targets?.length
    ? planGltfMorphs(buffer, mesh.targets, count, address)
    : undefined;
  if (morphs && "domain" in morphs) return morphs;
  return {
    source: mesh,
    uvs,
    normals,
    evidence,
    attributes,
    indices,
    meshes: new Map(),
    coordinates: new Map(),
    tangents: new Map(),
    exactPositions: stream.exactPositions === true,
    positions,
    influences,
    morphs,
  };

  function refuse(reason: string): IAutoMovieExportError {
    return exportError(
      "binding",
      address,
      null,
      "A supported rest model",
      reason,
      "Choose a delivery that represents the selected features.",
    );
  }
}
