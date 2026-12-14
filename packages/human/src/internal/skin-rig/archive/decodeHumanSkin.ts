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
import type { IHumanStoredSkin } from "./IHumanStoredSkin";
import { PREPARED_SKIN_VERSION } from "./PREPARED_SKIN_VERSION";
import { digestHumanSkinArchive } from "./digestHumanSkinArchive";
import { skinTensorElementSize } from "./skinTensorElementSize";
import { skinTensorType } from "./skinTensorType";

/**
 * Read a trusted local preparation, verifying its integrity and identity
 * before allocating the mesh arrays. Each referenced tensor must consume the
 * next eight-byte-aligned span of data exactly once. The payload is copied
 * once into storage the decoded skin owns — the input view may be unaligned
 * or reused by the caller — and every tensor then views that copy in place,
 * so no per-element boxing or conversion runs. Only physical vertices box,
 * restoring -1 to null.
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
  new Uint8Array(store).set(bytes.subarray(start, end));
  let used: number = 0;
  let count: number = 0;
  const stored: IHumanStoredSkin = JSON.parse(metadata.skin!, (key: string, value: unknown): unknown => {
    if (value === null || typeof value !== "object") return value;
    const record: Record<string, unknown> = value as Record<string, unknown>;
    if (record.negativeZero === true) return -0;
    if (typeof record.tensor !== "string") return value;
    const name: `${string}.${number}` = `${key}.${count++}`;
    const tensor: IHumanSkinTensor | undefined = header[name];
    const dtype: IHumanSkinTensor["dtype"] | null = skinTensorType(key);
    if (record.tensor !== name || tensor === undefined ||
        dtype === null || tensor.dtype !== dtype)
      throw new Error("Invalid prepared skin tensor reference");
    const element: number = skinTensorElementSize(dtype);
    const length: number = tensor.shape[0];
    const begin: number = used + ((8 - (used % 8)) % 8);
    const next: number = begin + length * element;
    if (tensor.shape.length !== 1 || !Number.isSafeInteger(length) || length < 0 ||
        tensor.data_offsets.length !== 2 ||
        tensor.data_offsets[0] !== begin ||
        tensor.data_offsets[1] !== next || next > store.byteLength)
      throw new Error("Invalid prepared skin tensor bounds");
    used = next;
    if (dtype === "I32") {
      const source: Int32Array = new Int32Array(store, begin, length);
      const indices: (number | null)[] = new Array(length);
      for (let i: number = 0; i < length; ++i)
        indices[i] = key === "vertices" && source[i] === -1 ? null : source[i]!;
      return indices;
    }
    switch (dtype) {
      case "F64":
        return new Float64Array(store, begin, length);
      case "F32":
        return new Float32Array(store, begin, length);
      case "U32":
        return new Uint32Array(store, begin, length);
      case "U16":
        return new Uint16Array(store, begin, length);
      case "I8":
        return new Int8Array(store, begin, length);
    }
  });
  if (used !== store.byteLength || count !== Object.keys(header).length - 1)
    throw new Error("Unconsumed prepared skin data");
  // The workspace mesh contracts fix the base attribute arrays as `number[]`,
  // so the dense mesh-level arrays box their single-precision values into
  // exactly representable doubles. The deformable arrays — morph deltas,
  // skin weights and indices, contact regions and fields — keep their typed
  // views into the owned copy without any per-element work.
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

/** Box one mesh's dense base attributes out of their decoded typed views. */
function boxMeshAttributes(mesh: IAutoMovieMesh): void {
  mesh.positions = box(mesh.positions);
  if (mesh.normals !== null) mesh.normals = box(mesh.normals);
  if (mesh.uvs !== null) mesh.uvs = box(mesh.uvs);
  if (mesh.colors !== undefined) mesh.colors = box(mesh.colors);
  if (mesh.reliefWeights !== undefined)
    mesh.reliefWeights = box(mesh.reliefWeights);
  if (mesh.indices !== null) mesh.indices = box(mesh.indices);
}

/** A dense copy of a decoded view as exact double values. */
function box(field: number[]): number[] {
  const out: number[] = new Array<number>(field.length);
  for (let i: number = 0; i < field.length; ++i) out[i] = field[i]!;
  return out;
}
