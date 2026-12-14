import { AutoMovieCoreSha256DigestPattern } from "@automovie/core";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieMesh,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { restoreHumanSkin } from "../restoreHumanSkin";
import type { IHumanSkinHeader } from "./IHumanSkinHeader";
import type { IHumanSkinTensor } from "./IHumanSkinTensor";
import type { IHumanSkinTensorEncoding } from "./IHumanSkinTensorEncoding";
import type { IHumanStoredSkin } from "./IHumanStoredSkin";
import { PREPARED_SKIN_VERSION } from "./PREPARED_SKIN_VERSION";
import { digestHumanSkinArchive } from "./digestHumanSkinArchive";
import { skinOctahedralNormalDecode } from "./skinOctahedralNormalDecode";
import { skinTensorElementSize } from "./skinTensorElementSize";
import { skinTensorType } from "./skinTensorType";

/**
 * Read a trusted local preparation, verifying its integrity and identity
 * before allocating the mesh arrays. Each referenced tensor must consume the
 * next eight-byte-aligned span of data exactly once. The payload is copied
 * once into storage the decoded skin owns — the input view may be unaligned
 * or reused by the caller — and every raw tensor then views that copy in
 * place while packed encodings (`u16-norm`, `oct16`, `snorm16-2`, `u8-norm`,
 * `sparse-u8-rgb`, narrow `U8`/`U16` indices) unpack directly into their
 * runtime arrays with zero intermediate boxing.
 */
export function decodeHumanSkin(
  bytes: Uint8Array,
  identity: string,
  maximumBytes: number,
): IAutoMovieHumanPreparedSkin {
  if (!Number.isSafeInteger(maximumBytes) || bytes.length > maximumBytes)
    throw new Error("Prepared skin exceeds byte budget");
  const end: number = bytes.length - 32;
  if (end < 8 || digestHumanSkinArchive(bytes.subarray(0, end)).some(
    (value: number, i: number): boolean => value !== bytes[end + i],
  )) throw new Error("Damaged prepared skin trailer");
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
  if (metadata.identity !== identity || !AutoMovieCoreSha256DigestPattern.test(identity))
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
  const stored: IHumanStoredSkin = JSON.parse(metadata.skin!, (key: string, value: unknown): unknown => {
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
    if (encoding === "u16-norm") {
      const source: Uint16Array = new Uint16Array(store, begin, length);
      const out: Float32Array = new Float32Array(length);
      for (let i: number = 0; i < length; ++i) out[i] = source[i]! / 65535;
      return out;
    }
    if (encoding === "u8-norm") {
      const out: number[] = new Array<number>(length);
      for (let i: number = 0; i < length; ++i)
        out[i] = Math.fround(storeBytes[begin + i]! / 255);
      return out;
    }
    if (encoding === "sparse-u8-rgb") {
      const total: unknown = record.count;
      if (
        typeof total !== "number" ||
        !Number.isSafeInteger(total) ||
        total < 0 ||
        total % 3 !== 0 ||
        total > maximumBytes ||
        length % 8 !== 0
      )
        throw new Error("Invalid prepared skin tensor bounds");
      const vertices: number = total / 3;
      const out: number[] = new Array<number>(total).fill(1);
      let previous: number = -1;
      for (let offset: number = begin; offset < next; offset += 8) {
        const v: number = storeView.getUint32(offset, true);
        if (v >= vertices || v <= previous)
          throw new Error("Invalid prepared skin tensor bounds");
        previous = v;
        out[3 * v] = Math.fround(storeBytes[offset + 4]! / 255);
        out[3 * v + 1] = Math.fround(storeBytes[offset + 5]! / 255);
        out[3 * v + 2] = Math.fround(storeBytes[offset + 6]! / 255);
      }
      return out;
    }
    if (encoding === "oct16") {
      if (length % 2 !== 0)
        throw new Error("Invalid prepared skin tensor bounds");
      const source: Int16Array = new Int16Array(store, begin, length);
      const vertices: number = length / 2;
      const out: number[] = new Array<number>(3 * vertices);
      for (let v: number = 0; v < vertices; ++v) {
        const [nx, ny, nz]: [number, number, number] =
          skinOctahedralNormalDecode(source[2 * v]!, source[2 * v + 1]!);
        out[3 * v] = nx;
        out[3 * v + 1] = ny;
        out[3 * v + 2] = nz;
      }
      return out;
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
      const source: Uint8Array = new Uint8Array(store, begin, length);
      const out: Uint16Array = new Uint16Array(length);
      for (let i: number = 0; i < length; ++i) out[i] = source[i]!;
      return out;
    }
    if (key === "indices" && tensor.dtype === "U16") {
      const source: Uint16Array = new Uint16Array(store, begin, length);
      const out: Uint32Array = new Uint32Array(length);
      for (let i: number = 0; i < length; ++i) out[i] = source[i]!;
      return out;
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
  // The workspace mesh contracts fix the base attribute arrays as `number[]`,
  // so dense typed views on those attributes box into exact binary32 doubles
  // when not already unpacked directly into `number[]`. The deformable arrays —
  // morph deltas, skin weights and indices, contact regions and fields — keep
  // their typed views or typed arrays with zero boxing.
  const meshes: IAutoMovieMesh[] = [
    stored.bodyMesh,
    ...stored.eyeMeshes.map((eye: IAutoMovieHumanPreparedSkinEye): IAutoMovieMesh => eye.mesh),
    ...stored.mouthMeshes.map((part: IAutoMovieHumanPreparedSkinMouthPart): IAutoMovieMesh => part.mesh),
  ];
  for (const mesh of meshes) boxMeshAttributes(mesh);
  if (meshes.length !== stored.model.parts.length)
    throw new Error("Prepared skin part count differs from mesh count");
  return restoreHumanSkin({
    ...stored,
    stages: [],
    model: {
      ...stored.model,
      skeleton: stored.skeleton,
      parts: stored.model.parts.map(
        (part: Omit<IAutoMovieModelPart, "geometry">, i: number): IAutoMovieModelPart => ({
          ...part,
          geometry: { type: "mesh", mesh: meshes[i]! },
        }),
      ),
    },
  });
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

/** Box one mesh's dense base attributes out of their decoded typed views. */
function boxMeshAttributes(mesh: IAutoMovieMesh): void {
  if (!Array.isArray(mesh.positions)) mesh.positions = box(mesh.positions);
  if (mesh.normals !== null && !Array.isArray(mesh.normals))
    mesh.normals = box(mesh.normals);
  if (mesh.uvs !== null && !Array.isArray(mesh.uvs)) mesh.uvs = box(mesh.uvs);
  if (mesh.colors !== undefined && !Array.isArray(mesh.colors))
    mesh.colors = box(mesh.colors);
  if (mesh.reliefWeights !== undefined && !Array.isArray(mesh.reliefWeights))
    mesh.reliefWeights = box(mesh.reliefWeights);
  if (mesh.indices !== null && !Array.isArray(mesh.indices))
    mesh.indices = box(mesh.indices);
}

/** A dense copy of a decoded view as exact double values. */
function box(field: ArrayLike<number>): number[] {
  const out: number[] = new Array<number>(field.length);
  for (let i: number = 0; i < field.length; ++i) out[i] = field[i]!;
  return out;
}
