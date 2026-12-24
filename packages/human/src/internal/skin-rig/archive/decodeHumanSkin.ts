import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { restoreHumanSkin } from "../restoreHumanSkin";
import { HumanSkinTensorReader } from "./HumanSkinTensorReader";
import type { IHumanSkinDecodeOptions } from "./IHumanSkinDecodeOptions";
import type { IHumanSkinTensor } from "./IHumanSkinTensor";
import type { IHumanStoredSkin } from "./IHumanStoredSkin";
import type { IPreparedMeshBuffers } from "./IPreparedMeshBuffers";
import { admitStoredHumanJaw } from "./admitStoredHumanJaw";
import { attachPreparedMeshBuffers } from "./attachPreparedMeshBuffers";
import { decodeOctahedralNormals } from "./decodeOctahedralNormals";
import { readSkinEnvelope } from "./readSkinEnvelope";
import { restoreHumanSkinCorrectives } from "./restoreHumanSkinCorrectives";
import { restoreHumanSkinRows } from "./restoreHumanSkinRows";
import { skinShapeSteps } from "./skinShapeSteps";
import { unpackHumanSkinChart } from "./unpackHumanSkinChart";
import { unpackHumanSkinIndices } from "./unpackHumanSkinIndices";
import { unpackHumanSkinPositions } from "./unpackHumanSkinPositions";
import { unpackHumanSkinSteps } from "./unpackHumanSkinSteps";

/**
 * Read a trusted local preparation, verifying its integrity and identity
 * before allocating the mesh arrays. Each referenced tensor must consume the
 * next eight-byte-aligned span of data exactly once. The payload is copied
 * once into storage the decoded skin owns — the input view may be unaligned
 * or reused by the caller — and every raw tensor then views that copy in
 * place while packed encodings (`u16-norm`, `oct16`, `snorm16-2`, `u8-norm`,
 * `sparse-u8-rgb`, narrow `U8` bone indices) unpack directly into typed arrays
 * with zero `number[]` boxing. Base mesh attributes ride under
 * `PREPARED_MESH_BUFFERS` with lazy boxing accessors so public JSON, typia
 * and structural-equality contracts stay unchanged.
 */
export function decodeHumanSkin(
  bytes: Uint8Array,
  identity: string,
  maximumBytes: number,
  options?: IHumanSkinDecodeOptions,
): IAutoMovieHumanPreparedSkin {
  const { header, start, end }: ReturnType<typeof readSkinEnvelope> =
    readSkinEnvelope(bytes, identity, maximumBytes, options);
  const metadata: Record<string, string> = header.__metadata__;

  // One bulk copy into owned, zero-based storage. Every tensor is padded to
  // eight bytes in the file, so its offset in the copy stays a multiple of
  // its element size and the view constructor accepts it aligned.
  const store: ArrayBuffer = new ArrayBuffer(end - start);
  const storeBytes: Uint8Array = new Uint8Array(store);
  storeBytes.set(bytes.subarray(start, end));
  const storeView: DataView = new DataView(store);
  const tensors: HumanSkinTensorReader = new HumanSkinTensorReader(
    header,
    store.byteLength,
  );
  // All expanded index tensors together may occupy at most eight times
  // the preceding payload. Sparse morph indices compress to tiny runs.
  let packedIndices: number = 0;
  // Movement shapes have the same allowance. A rigid shape compresses alike.
  let packedSteps: number = 0;
  const stored: IHumanStoredSkin = JSON.parse(metadata.skin!, (
    key: string,
    value: unknown,
  ): unknown => {
    if (value === null || typeof value !== "object") return value;
    const record: Record<string, unknown> = value as Record<string, unknown>;
    if (record.negativeZero === true) return -0;
    if (typeof record.tensor !== "string") return value;
    const encoding: unknown = record.encoding;
    const tensor: IHumanSkinTensor = tensors.read(key, record.tensor, encoding);
    const length: number = tensor.shape[0];
    const [begin, next]: [number, number] = tensor.data_offsets;
    if (encoding === "f64-chart")
      return unpackHumanSkinChart(storeBytes.subarray(begin, next), record.count, store.byteLength);
    if (encoding === "f32-planes")
      return unpackHumanSkinPositions(storeBytes.subarray(begin, next), record.count);
    if (encoding === "step-planes") {
      const offsets: Float32Array = unpackHumanSkinSteps(
        storeBytes.subarray(begin, next),
        record.count,
        skinShapeSteps(key as "positions" | "normals"),
        2 * begin - packedSteps,
      );
      packedSteps += offsets.length;
      return offsets;
    }
    if (encoding === "u32-deltas") {
      const indices = unpackHumanSkinIndices(
        storeBytes.subarray(begin, next),
        record.count,
        2 * begin - packedIndices,
      );
      packedIndices += indices.length;
      return indices;
    }
    if (encoding === "u16-norm") {
      const source: Uint16Array = new Uint16Array(store, begin, length);
      const out: Float32Array = new Float32Array(length);
      for (let i: number = 0; i < length; ++i) out[i] = source[i]! / 65535;
      return out;
    }
    if (encoding === "u8-norm") {
      const out: Float32Array = new Float32Array(length);
      for (let i: number = 0; i < length; ++i)
        out[i] = storeBytes[begin + i]! / 255;
      return out;
    }
    if (encoding === "sparse-u8-rgb") {
      const total: unknown = record.count;
      if (
        typeof total !== "number" ||
        !Number.isSafeInteger(total) ||
        total < 0 ||
        total % 3 !== 0 ||
        length % 8 !== 0 ||
        length / 8 > total / 3 ||
        total * 4 > store.byteLength ||
        total * 4 > maximumBytes
      )
        throw new Error("Invalid prepared skin tensor bounds");
      const vertices: number = total / 3;
      const out: Float32Array = new Float32Array(total).fill(1);
      let previous: number = -1;
      for (let offset: number = begin; offset < next; offset += 8) {
        const v: number = storeView.getUint32(offset, true);
        if (v >= vertices || v <= previous)
          throw new Error("Invalid prepared skin tensor bounds");
        previous = v;
        out[3 * v] = storeBytes[offset + 4]! / 255;
        out[3 * v + 1] = storeBytes[offset + 5]! / 255;
        out[3 * v + 2] = storeBytes[offset + 6]! / 255;
      }
      return out;
    }
    if (encoding === "oct16") {
      if (length % 2 !== 0)
        throw new Error("Invalid prepared skin tensor bounds");
      return decodeOctahedralNormals(new Int16Array(store, begin, length));
    }
    if (encoding === "snorm16-2") {
      const source: Int16Array = new Int16Array(store, begin, length);
      const out: Float32Array = new Float32Array(length);
      for (let i: number = 0; i < length; ++i) out[i] = source[i]! / 16383.5;
      return out;
    }
    if (tensor.dtype === "I32") {
      const source: Int32Array = new Int32Array(store, begin, length);
      const indices: (number | null)[] = new Array(length);
      for (let i: number = 0; i < length; ++i)
        indices[i] = key === "vertices" && source[i] === -1 ? null : source[i]!;
      return indices;
    }
    if (key === "boneIndices" && tensor.dtype === "U8") {
      return new Uint16Array(new Uint8Array(store, begin, length));
    }
    switch (tensor.dtype) {
      case "F64":
        return new Float64Array(store, begin, length);
      case "F32":
        return new Float32Array(store, begin, length);
      case "U32":
        return new Uint32Array(store, begin, length);
      case "U16":
        return new Uint16Array(store, begin, length);
      case "I16":
        return new Int16Array(store, begin, length);
      case "U8":
        return new Uint8Array(store, begin, length);
      case "I8":
        return new Int8Array(store, begin, length);
    }
  });
  tensors.finish();
  if (
    stored.coordinates.length !== 0 &&
    stored.coordinates.length !== stored.bodyMesh.positions.length
  )
    throw new Error("Prepared skin chart does not match the body");
  admitStoredHumanJaw(stored.jaw);
  // Attach decoded typed base attributes under PREPARED_MESH_BUFFERS with lazy
  // boxing accessors so decode and GPU upload allocate zero boxed number[]
  // arrays while public JSON, typia and structural equality stay unchanged.
  // Sparse morph target U16 indices widen to Uint32Array to match
  // IAutoMovieMeshMorphTarget and compactHumanSkin.
  const { skin: bodySkin }: IHumanStoredSkin["bodyMesh"] = stored.bodyMesh;
  const bodyMesh: IAutoMovieMesh = {
    ...stored.bodyMesh,
    skin: bodySkin === null
      ? null
      : restoreSkin(bodySkin, stored.bodyMesh.positions.length / 3),
  };
  const meshes: IAutoMovieMesh[] = [
    bodyMesh,
    ...stored.eyeMeshes.map((
      eye: IAutoMovieHumanPreparedSkinEye,
    ): IAutoMovieMesh => eye.mesh),
    ...stored.mouthMeshes.map((
      part: IAutoMovieHumanPreparedSkinMouthPart,
    ): IAutoMovieMesh => part.mesh),
  ];
  for (const mesh of meshes) prepareDecodedMesh(mesh);
  if (meshes.length !== stored.model.parts.length)
    throw new Error("Prepared skin part count differs from mesh count");
  return restoreHumanSkin({
    ...stored,
    bodyMesh,
    stages: [],
    model: {
      ...stored.model,
      skeleton: stored.skeleton,
      parts: stored.model.parts.map(
        (
          part: Omit<IAutoMovieModelPart, "geometry">,
          i: number,
        ): IAutoMovieModelPart => ({
          ...part,
          geometry: { type: "mesh", mesh: meshes[i]! },
        }),
      ),
    },
  });
}

/** The body's skin from its stored influences and correctives. */
function restoreSkin(
  {
    rowLengths,
    boneIndices,
    weights,
    correctives,
    ...rest
  }: NonNullable<IHumanStoredSkin["bodyMesh"]["skin"]>,
  vertexCount: number,
): IAutoMovieMeshSkin {
  // The influences stay typed, as the preparation leaves them.
  return {
    ...rest,
    ...restoreHumanSkinRows(
      { rowLengths, boneIndices, weights },
      vertexCount,
      rest.influences ?? 4,
    ),
    ...(correctives === undefined
      ? {}
      : { correctives: restoreHumanSkinCorrectives(correctives, vertexCount) }),
  } as unknown as IAutoMovieMeshSkin;
}

/** Move one decoded mesh's typed base attributes behind lazy boxing accessors. */
function prepareDecodedMesh(mesh: IAutoMovieMesh): void {
  const buffers: IPreparedMeshBuffers = {};
  const positions: unknown = mesh.positions;
  if (positions instanceof Float32Array) buffers.positions = positions;
  const normals: unknown = mesh.normals;
  if (normals instanceof Float32Array) buffers.normals = normals;
  const uvs: unknown = mesh.uvs;
  if (uvs instanceof Float32Array) buffers.uvs = uvs;
  const colors: unknown = mesh.colors;
  if (colors instanceof Float32Array) buffers.colors = colors;
  const reliefWeights: unknown = mesh.reliefWeights;
  if (reliefWeights instanceof Float32Array)
    buffers.reliefWeights = reliefWeights;
  const indices: unknown = mesh.indices;
  if (indices instanceof Uint16Array || indices instanceof Uint32Array)
    buffers.indices = indices;
  attachPreparedMeshBuffers(mesh, buffers);
  if (mesh.targets !== undefined) {
    for (const target of mesh.targets) {
      const targetIndices: unknown = target.indices;
      if (targetIndices instanceof Uint16Array)
        target.indices = new Uint32Array(targetIndices);
    }
  }
}
