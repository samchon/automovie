import { AutoMovieGeometrySha256DigestPattern } from "@automovie/geometry";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { restoreHumanSkin } from "../restoreHumanSkin";
import type { IHumanSkinDecodeOptions } from "./IHumanSkinDecodeOptions";
import type { IHumanSkinHeader } from "./IHumanSkinHeader";
import type { IHumanSkinTensor } from "./IHumanSkinTensor";
import type { IHumanSkinTensorEncoding } from "./IHumanSkinTensorEncoding";
import type { IHumanStoredSkin } from "./IHumanStoredSkin";
import type { IPreparedMeshBuffers } from "./IPreparedMeshBuffers";
import { PREPARED_SKIN_VERSION } from "./PREPARED_SKIN_VERSION";
import { admitStoredHumanJaw } from "./admitStoredHumanJaw";
import { attachPreparedMeshBuffers } from "./attachPreparedMeshBuffers";
import { decodeOctahedralNormals } from "./decodeOctahedralNormals";
import { digestHumanSkinArchive } from "./digestHumanSkinArchive";
import { restoreHumanSkinCorrectives } from "./restoreHumanSkinCorrectives";
import { restoreHumanSkinRows } from "./restoreHumanSkinRows";
import { skinTensorElementSize } from "./skinTensorElementSize";
import { skinTensorType } from "./skinTensorType";
import { unpackHumanSkinChart } from "./unpackHumanSkinChart";
import { unpackHumanSkinPositions } from "./unpackHumanSkinPositions";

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
  if (!Number.isSafeInteger(maximumBytes) || bytes.length > maximumBytes)
    throw new Error("Prepared skin exceeds byte budget");
  const end: number = bytes.length - 32;
  if (end < 8) throw new Error("Damaged prepared skin trailer");
  const payload: Uint8Array = bytes.subarray(0, end);
  const trailer: Uint8Array =
    options?.digest === undefined
      ? digestHumanSkinArchive(payload)
      : options.digest(payload);
  if (trailer.byteLength !== 32)
    throw new Error(
      `decodeHumanSkin: digest hook returned ${trailer.byteLength} bytes, expected 32`,
    );
  for (let i: number = 0; i < 32; ++i)
    if (trailer[i] !== bytes[end + i])
      throw new Error("Damaged prepared skin trailer");
  const view: DataView = new DataView(bytes.buffer, bytes.byteOffset, end);
  const start: number = 8 + Number(view.getBigUint64(0, true));
  if (start > end || start % 8 !== 0 || bytes[8] !== 0x7b)
    throw new Error("Invalid prepared skin header");
  const header: IHumanSkinHeader = JSON.parse(
    new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(8, start)),
  );
  const metadata: Record<string, string> = header.__metadata__;
  if (metadata?.version !== String(PREPARED_SKIN_VERSION))
    throw new Error("Unsupported prepared skin version");
  if (
    metadata.identity !== identity ||
    !AutoMovieGeometrySha256DigestPattern.test(identity)
  )
    throw new Error("Incompatible prepared skin identity");

  // One bulk copy into owned, zero-based storage. Every tensor is padded to
  // eight bytes in the file, so its offset in the copy stays a multiple of
  // its element size and the view constructor accepts it aligned.
  const store: ArrayBuffer = new ArrayBuffer(end - start);
  const storeBytes: Uint8Array = new Uint8Array(store);
  storeBytes.set(bytes.subarray(start, end));
  const storeView: DataView = new DataView(store);
  let used: number = 0;
  let count: number = 0;
  const stored: IHumanStoredSkin = JSON.parse(metadata.skin!, (
    key: string,
    value: unknown,
  ): unknown => {
    if (value === null || typeof value !== "object") return value;
    const record: Record<string, unknown> = value as Record<string, unknown>;
    if (record.negativeZero === true) return -0;
    if (typeof record.tensor !== "string") return value;
    const name: `${string}.${number}` = `${key}.${count++}`;
    const tensor: IHumanSkinTensor | undefined = header[name];
    const encoding: IHumanSkinTensorEncoding | undefined =
      typeof record.encoding === "string"
        ? (record.encoding as IHumanSkinTensorEncoding)
        : undefined;
    if (
      record.tensor !== name ||
      tensor === undefined ||
      !admitTensor(key, tensor.dtype, encoding)
    )
      throw new Error("Invalid prepared skin tensor reference");
    const element: number = skinTensorElementSize(tensor.dtype);
    const length: number = tensor.shape[0];
    const begin: number = used + ((8 - (used % 8)) % 8);
    const next: number = begin + length * element;
    if (tensor.shape.length !== 1 || !Number.isSafeInteger(length) || length < 0 ||
        tensor.data_offsets.length !== 2 ||
        tensor.data_offsets[0] !== begin ||
        tensor.data_offsets[1] !== next || next > store.byteLength)
      throw new Error("Invalid prepared skin tensor bounds");
    used = next;
    if (encoding === "f64-chart")
      return unpackHumanSkinChart(storeBytes.subarray(begin, next), record.count, store.byteLength);
    if (encoding === "f32-planes")
      return unpackHumanSkinPositions(storeBytes.subarray(begin, next), record.count);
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
  if (used !== store.byteLength || count !== Object.keys(header).length - 1)
    throw new Error("Unconsumed prepared skin data");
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

/** Verify that a tensor's dtype and wire encoding are admitted for its field key. */
function admitTensor(
  key: string,
  dtype: IHumanSkinTensor["dtype"],
  encoding: IHumanSkinTensorEncoding | undefined,
): boolean {
  const base: IHumanSkinTensor["dtype"] | null = skinTensorType(key);
  if (base === null) return false;
  if (encoding === undefined) {
    if (dtype === base) return true;
    if (key === "boneIndices" && dtype === "U8") return true;
    if (key === "indices" && dtype === "U16") return true;
    return false;
  }
  switch (encoding) {
    case "f64-chart":
      return key === "coordinates" && dtype === "U8";
    case "f32-planes":
      return key === "positions" && dtype === "U8";
    case "u16-norm":
      return key === "weights" && dtype === "U16";
    case "u8-norm":
    case "sparse-u8-rgb":
      return key === "colors" && dtype === "U8";
    case "oct16":
    case "snorm16-2":
      return key === "normals" && dtype === "I16";
    default:
      return false;
  }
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
