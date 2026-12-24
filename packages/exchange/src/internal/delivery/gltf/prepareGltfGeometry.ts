import {
  AutoMovieGeometryPrimitiveMeshingOperations,
  AutoMovieGeometryRenderInventoryOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieExportObservation,
  IAutoMovieGeometry,
  IAutoMovieMesh,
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
import { settleGltfIndices } from "./settleGltfIndices";

/**
 * Realize shared local streams once, before material-specific tangent frames.
 *
 * A stream that the file cannot hold is left out and told. An error answers where
 * the output limit ends or no surface is left.
 */
export function prepareGltfGeometry(
  buffer: IGltfBuffer,
  geometry: IAutoMovieGeometry,
  slots: number,
  address: string,
  tell: (error: IAutoMovieExportError) => void,
): IGltfGeometry | IAutoMovieExportError {
  const result: ReturnType<typeof AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometryResult> =
    AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometryResult(geometry);
  if (!result.value) return refuse("The surface could not be tessellated.");
  if (!result.success || !result.value.complete)
    note("The surface could not be tessellated completely. The part of it that could is written.");
  // A prepared template's public getters would box its views and retire them
  // for every other reader of the same model, Render's upload included.
  const detached: IAutoMovieMesh = detachShapeMesh(
    result.value.mesh,
    AutoMovieGeometryRenderInventoryOperations.readPreparedMeshBuffers(
      result.value.mesh,
    ),
  );
  const count: number = detached.positions.length / 3;
  const triangles: ArrayLike<number> | null = settleGltfIndices(
    detached.indices,
    count,
    note,
  );
  const mesh: IAutoMovieMesh = triangles === detached.indices
    ? detached
    : { ...detached, indices: triangles as IAutoMovieMesh["indices"] };
  const attributes: Record<string, number> = {};
  const evidence: IAutoMovieExportObservation[] = [];
  let indices: number | undefined;
  // The file holds neither relief nor contact, so a fault there changes nothing it shows.
  const relief: ArrayLike<number> | null | undefined = mesh.reliefWeights;
  if (
    relief &&
    (relief.length !== count ||
    Array.prototype.some.call(relief, (
    value: number,
  ): boolean => value < 0))
  )
    note("Relief requires a finite nonnegative slope factor per vertex.");
  if (
    mesh.contact &&
    (!mesh.skin ||
    mesh.contact.vertexRegions.length !== count)
  )
    note("Contact requires a skeletal skin and matching per-vertex region slots.");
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
    if (typeof accessor !== "number") {
      if (accessor.kind === "capacity") return accessor;
      tell(accessor);
      continue;
    }
    const packed: ArrayLike<number> = buffer.streams.at(-1)!.values;
    if (!(packed instanceof
      Float32Array))
      return refuse("A FLOAT texture coordinate stream is required.");
    uvs.set(set, { accessor, source, packed });
  }
  if (mesh.colors) {
    const beyond: boolean = Array.prototype.some.call(
      mesh.colors,
      (value: number): boolean => value < 0 || value > 1,
    );
    if (beyond)
      note("A vertex color lies outside zero to one. It is written at the nearest limit.");
    const color: number | IAutoMovieExportError = planGltfAttribute(
      buffer,
      "COLOR_0",
      beyond
        ? Array.from(mesh.colors, (value: number): number =>
            Math.min(1, Math.max(0, value)),
          )
        : mesh.colors,
      count,
      address,
      evidence,
      mesh.colors,
    );
    if (typeof color === "number") attributes.COLOR_0 = color;
    else if (color.kind === "capacity") return color;
    else tell(color);
  }
  if (positions.length > (buffer.limit - buffer.length) / 4)
    return exportError("capacity", address, count, "Space for the vertex normals",
      "Normal vectors exceed the remaining output limit.", "Increase the limit or narrow the selection.");
  const { normals, original }: ReturnType<typeof prepareGltfNormals> =
    prepareGltfNormals(mesh, positions, note);
  const normal: number | IAutoMovieExportError = planGltfAttribute(
    buffer,
    "NORMAL",
    normals,
    count,
    address,
    evidence,
    original,
  );
  if (typeof normal !== "number") return normal;
  attributes.NORMAL = normal;
  const skin: IGltfGeometry["skin"] = mesh.skin ?? mesh.partSkin;
  const palette: ReturnType<typeof planGltfInfluences> | undefined = skin
    ? planGltfInfluences(buffer, attributes, skin, count, slots, address, tell)
    : undefined;
  let influences: IGltfGeometry["influences"];
  if (palette && "domain" in palette) {
    if (palette.kind === "capacity") return palette;
    tell(palette);
  } else influences = palette;
  const morphs: ReturnType<typeof planGltfMorphs> | undefined = mesh.targets?.length
    ? planGltfMorphs(buffer, mesh.targets, count, address, tell)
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
    skin: influences && skin,
    influences,
    morphs,
  };

  function note(reason: string): void {
    tell(refuse(reason));
  }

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
