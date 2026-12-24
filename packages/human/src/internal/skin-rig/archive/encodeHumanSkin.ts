import { AutoMovieGeometrySha256DigestPattern } from "@automovie/geometry";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { IHumanSkinSubStageProfile } from "../IHumanSkinSubStageProfile";
import type { IHumanSkinEncodeOptions } from "./IHumanSkinEncodeOptions";
import type { IHumanSkinTensor } from "./IHumanSkinTensor";
import type { IHumanSkinTensorEncoding } from "./IHumanSkinTensorEncoding";
import type { IHumanStoredSkin } from "./IHumanStoredSkin";
import type { IPreparedMeshBuffers } from "./IPreparedMeshBuffers";
import { PREPARED_SKIN_PRODUCER } from "./PREPARED_SKIN_PRODUCER";
import { PREPARED_SKIN_VERSION } from "./PREPARED_SKIN_VERSION";
import { digestHumanSkinArchive } from "./digestHumanSkinArchive";
import { encodeOctahedralNormalsInto } from "./encodeOctahedralNormalsInto";
import { packHumanSkinChart } from "./packHumanSkinChart";
import { packHumanSkinIndices } from "./packHumanSkinIndices";
import { packHumanSkinPositions } from "./packHumanSkinPositions";
import { packHumanSkinSteps } from "./packHumanSkinSteps";
import { readPreparedMeshBuffers } from "./readPreparedMeshBuffers";
import { skinShapeSteps } from "./skinShapeSteps";
import { skinTensorElementSize } from "./skinTensorElementSize";
import { skinTensorType } from "./skinTensorType";
import { storeHumanSkinCorrectives } from "./storeHumanSkinCorrectives";
import { storeHumanSkinRows } from "./storeHumanSkinRows";

const IS_LITTLE_ENDIAN: boolean =
  new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

/**
 * The safetensors layout (safetensors/safetensors, README, Format), followed
 * by the raw SHA-256 of the entire file. The skin metadata refers to each
 * flat array by tensor name and optional wire encoding. Every tensor starts at
 * a multiple of eight bytes from the data start, so a decode can view each
 * tensor in place whatever its element size, and the zero padding keeps the
 * byte stream deterministic. A physical vertex of -1 is null.
 */
export function encodeHumanSkin(
  prepared: IAutoMovieHumanPreparedSkin,
  identity: string,
  maximumBytes: number,
  options?: IHumanSkinEncodeOptions,
): Uint8Array<ArrayBuffer> {
  if (!AutoMovieGeometrySha256DigestPattern.test(identity))
    throw new Error("Invalid prepared skin identity");
  // Reject an impossible budget before visiting the skin. While collecting
  // fields the payload alone already gives a lower bound on archive size.
  const envelope: number = 8 + 32;
  if (!Number.isSafeInteger(maximumBytes) || maximumBytes < envelope)
    throw new Error("Prepared skin exceeds byte budget");
  const onSubStage: ((entry: IHumanSkinSubStageProfile) => void) | undefined =
    options?.onSubStage;
  const tPlan: number = onSubStage === undefined ? 0 : performance.now();
  const bodyMesh: IAutoMovieMesh = unwrapMeshForEncode(prepared.bodyMesh);
  const eyeMeshes: IAutoMovieHumanPreparedSkinEye[] = prepared.eyeMeshes.map(
    (eye: IAutoMovieHumanPreparedSkinEye): IAutoMovieHumanPreparedSkinEye => ({
      ...eye,
      mesh: unwrapMeshForEncode(eye.mesh),
    }),
  );
  const mouthMeshes: IAutoMovieHumanPreparedSkinMouthPart[] =
    prepared.mouthMeshes.map(
      (
        part: IAutoMovieHumanPreparedSkinMouthPart,
      ): IAutoMovieHumanPreparedSkinMouthPart => ({
        ...part,
        mesh: unwrapMeshForEncode(part.mesh),
      }),
    );
  const meshNormals: Set<unknown> = new Set();
  const morphPositions: Set<unknown> = new Set();
  const morphNormals: Set<unknown> = new Set();
  const collectMeshes: readonly IAutoMovieMesh[] = [
    bodyMesh,
    ...eyeMeshes.map((eye: IAutoMovieHumanPreparedSkinEye): IAutoMovieMesh => eye.mesh),
    ...mouthMeshes.map((
      part: IAutoMovieHumanPreparedSkinMouthPart,
    ): IAutoMovieMesh => part.mesh),
  ];
  for (const mesh of collectMeshes) {
    if (mesh.normals !== null) meshNormals.add(mesh.normals);
    for (const target of mesh.targets ?? []) {
      morphPositions.add(target.positions);
      if (target.normals !== null) morphNormals.add(target.normals);
    }
  }
  // A floor's points hold their few shares in full, which no mesh reads.
  const floorWeights: Set<unknown> = new Set(
    (prepared.skeleton.floors ?? []).flatMap(({ points }) =>
      points.map(({ weights }) => weights),
    ),
  );
  const {
    coordinate: _coordinate,
    locate: _locate,
    instantiate: _instantiate,
    stages: _stages,
    model,
    ...data
  } = prepared;
  const { skeleton: _skeleton, parts, ...properties } = model;
  const stored: IHumanStoredSkin = {
    ...data,
    bodyMesh: { ...bodyMesh, skin: storeSkin(bodyMesh) },
    eyeMeshes,
    mouthMeshes,
    ...(options?.includeCoordinates === false
      ? { coordinates: new Float64Array(0) }
      : {}),
    model: {
      ...properties,
      parts: parts.map(
        (
          { geometry: _geometry, ...part }: IAutoMovieModelPart,
        ): Omit<IAutoMovieModelPart, "geometry"> => part,
      ),
    },
  };
  const tensors: Record<string, IHumanSkinTensor> = {};
  const entries: IPlannedTensor[] = [];
  let size: number = 0;
  let packedIndices: number = 0;
  let packedSteps: number = 0;
  const skin: string = JSON.stringify(stored, (
    key: string,
    value: unknown,
  ): unknown => {
    if (Object.is(value, -0)) return { negativeZero: true };
    if (!Array.isArray(value) && !ArrayBuffer.isView(value)) return value;
    const baseType: IHumanSkinTensor["dtype"] | null = skinTensorType(key);
    if (baseType === null || floorWeights.has(value)) return value;
    const field: ArrayLike<number | null> = value as ArrayLike<number | null>;
    const planned: IPlannedTensor = planTensor(
      key,
      baseType,
      field,
      meshNormals.has(value),
      morphPositions.has(value),
      morphNormals.has(value),
      2 * size - packedIndices,
      2 * size - packedSteps,
    );
    if (planned.encoding === "u32-deltas") packedIndices += field.length;
    if (planned.encoding === "step-planes") packedSteps += field.length;
    const begin: number = size + ((8 - (size % 8)) % 8);
    size = begin + planned.length * skinTensorElementSize(planned.dtype);
    if (size + envelope > maximumBytes)
      throw new Error("Prepared skin exceeds byte budget");
    // Tensor names index fields in visitation order, as the decoder expects.
    const tensorName: string = `${key}.${entries.length}`;
    entries.push(planned);
    tensors[tensorName] = {
      dtype: planned.dtype,
      shape: [planned.length],
      data_offsets: [begin, size],
    };
    return {
      tensor: tensorName,
      ...(planned.encoding === undefined ? {} : { encoding: planned.encoding }),
      ...(planned.count === undefined ? {} : { count: planned.count }),
    };
  });
  const header: Uint8Array = new TextEncoder().encode(
    JSON.stringify({
      __metadata__: {
        version: String(PREPARED_SKIN_VERSION),
        identity,
        producer: PREPARED_SKIN_PRODUCER,
        skin,
      },
      ...tensors,
    }),
  );
  const length: number = 8 * Math.ceil(header.length / 8);
  const total: number = envelope + length + size;
  if (total > maximumBytes)
    throw new Error("Prepared skin exceeds byte budget");
  if (onSubStage !== undefined) {
    let u16NormTensors: number = 0;
    let oct16Tensors: number = 0;
    let snorm16Tensors: number = 0;
    let colorTensors: number = 0;
    let directCopyTensors: number = 0;
    let scalarLoopTensors: number = 0;
    for (const planned of entries) {
      if (planned.encoding === "u16-norm") ++u16NormTensors;
      else if (planned.encoding === "oct16") ++oct16Tensors;
      else if (planned.encoding === "snorm16-2") ++snorm16Tensors;
      else if (
        planned.encoding === "u8-norm" ||
        planned.encoding === "sparse-u8-rgb"
      )
        ++colorTensors;
      else if (copiesMatching(planned.dtype, planned.field))
        ++directCopyTensors;
      else ++scalarLoopTensors;
    }
    onSubStage({
      stage: "encode",
      subStage: "planAndJson",
      milliseconds: performance.now() - tPlan,
      counts: {
        tensors: entries.length,
        headerBytes: length,
        payloadBytes: size,
        u16NormTensors,
        oct16Tensors,
        snorm16Tensors,
        colorTensors,
        directCopyTensors,
        scalarLoopTensors,
      },
    });
  }
  const tWrite: number = onSubStage === undefined ? 0 : performance.now();
  let totalElements: number = 0;
  const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(total);
  const view: DataView = new DataView(bytes.buffer);
  view.setBigUint64(0, BigInt(length), true);
  bytes.set(header, 8);
  bytes.fill(0x20, 8 + header.length, 8 + length);
  let offset: number = 8 + length;
  for (const planned of entries) {
    if (onSubStage !== undefined) totalElements += planned.length;
    offset += (8 - (offset % 8)) % 8;
    const field: ArrayLike<number | null> = planned.field;
    const count: number = planned.length;
    if (planned.encoding === "u16-norm") {
      if (IS_LITTLE_ENDIAN) {
        const out: Uint16Array = new Uint16Array(bytes.buffer, offset, count);
        for (let i: number = 0; i < count; ++i)
          out[i] = Math.max(
            0,
            Math.min(65535, Math.round((field[i] as number) * 65535)),
          );
        offset += 2 * count;
      } else {
        for (let i: number = 0; i < count; ++i, offset += 2)
          view.setUint16(
            offset,
            Math.max(
              0,
              Math.min(65535, Math.round((field[i] as number) * 65535)),
            ),
            true,
          );
      }
      continue;
    }
    if (planned.encoding === "u8-norm") {
      for (let i: number = 0; i < count; ++i, ++offset)
        bytes[offset] = Math.max(
          0,
          Math.min(255, Math.round((field[i] as number) * 255)),
        );
      continue;
    }
    if (planned.encoding === "sparse-u8-rgb") {
      const vertices: number = field.length / 3;
      for (let v: number = 0; v < vertices; ++v) {
        const r: number = field[3 * v] as number;
        const g: number = field[3 * v + 1] as number;
        const b: number = field[3 * v + 2] as number;
        if (r === 1 && g === 1 && b === 1) continue;
        view.setUint32(offset, v, true);
        bytes[offset + 4] = Math.max(0, Math.min(255, Math.round(r * 255)));
        bytes[offset + 5] = Math.max(0, Math.min(255, Math.round(g * 255)));
        bytes[offset + 6] = Math.max(0, Math.min(255, Math.round(b * 255)));
        bytes[offset + 7] = 0;
        offset += 8;
      }
      continue;
    }
    if (planned.encoding === "oct16") {
      offset = encodeOctahedralNormalsInto(field, view, offset);
      continue;
    }
    if (planned.encoding === "snorm16-2") {
      if (IS_LITTLE_ENDIAN) {
        const out: Int16Array = new Int16Array(bytes.buffer, offset, count);
        for (let i: number = 0; i < count; ++i)
          out[i] = Math.max(
            -32767,
            Math.min(32767, Math.round((field[i] as number) * 16383.5)),
          );
        offset += 2 * count;
      } else {
        for (let i: number = 0; i < count; ++i, offset += 2)
          view.setInt16(
            offset,
            Math.max(
              -32767,
              Math.min(32767, Math.round((field[i] as number) * 16383.5)),
            ),
            true,
          );
      }
      continue;
    }
    // The fresh buffer starts zeroed, so alignment padding needs no write.
    // A matching typed array copies as one block; anything else writes per
    // element through aligned little-endian typed views (or DataView fallback).
    if (copiesMatching(planned.dtype, field)) {
      const byteLength: number = count * skinTensorElementSize(planned.dtype);
      const target: Uint8Array = new Uint8Array(
        bytes.buffer,
        offset,
        byteLength,
      );
      target.set(
        new Uint8Array(
          (field as unknown as ArrayBufferView).buffer,
          (field as unknown as ArrayBufferView).byteOffset,
          byteLength,
        ),
      );
      offset += byteLength;
      continue;
    }
    const element: number = skinTensorElementSize(planned.dtype);
    if (IS_LITTLE_ENDIAN) {
      switch (planned.dtype) {
        case "F64": {
          new Float64Array(bytes.buffer, offset, count).set(
            field as ArrayLike<number>,
          );
          break;
        }
        case "F32": {
          new Float32Array(bytes.buffer, offset, count).set(
            field as ArrayLike<number>,
          );
          break;
        }
        case "I32": {
          const out: Int32Array = new Int32Array(bytes.buffer, offset, count);
          if (planned.nullable) {
            for (let i: number = 0; i < count; ++i) out[i] = field[i] ?? -1;
          } else {
            out.set(field as ArrayLike<number>);
          }
          break;
        }
        case "U32": {
          new Uint32Array(bytes.buffer, offset, count).set(
            field as ArrayLike<number>,
          );
          break;
        }
        case "U16": {
          new Uint16Array(bytes.buffer, offset, count).set(
            field as ArrayLike<number>,
          );
          break;
        }
        case "I16": {
          new Int16Array(bytes.buffer, offset, count).set(
            field as ArrayLike<number>,
          );
          break;
        }
        case "U8": {
          bytes.set(field as ArrayLike<number>, offset);
          break;
        }
        case "I8": {
          new Int8Array(bytes.buffer, offset, count).set(
            field as ArrayLike<number>,
          );
          break;
        }
      }
      offset += count * element;
      continue;
    }
    for (let i: number = 0; i < count; ++i) {
      const value: number = field[i] ?? -1;
      switch (planned.dtype) {
        case "F64":
          view.setFloat64(offset, value, true);
          break;
        case "F32":
          view.setFloat32(offset, value, true);
          break;
        case "I32":
          view.setInt32(offset, value, true);
          break;
        case "U32":
          view.setUint32(offset, value, true);
          break;
        case "U16":
          view.setUint16(offset, value, true);
          break;
        case "I16":
          view.setInt16(offset, value, true);
          break;
        case "U8":
          bytes[offset] = value;
          break;
        case "I8":
          view.setInt8(offset, value);
          break;
      }
      offset += element;
    }
  }
  if (onSubStage !== undefined) {
    onSubStage({
      stage: "encode",
      subStage: "writeTensors",
      milliseconds: performance.now() - tWrite,
      counts: {
        tensors: entries.length,
        payloadBytes: size,
        totalElements,
      },
    });
  }
  const tDigest: number = onSubStage === undefined ? 0 : performance.now();
  const payload: Uint8Array = bytes.subarray(0, offset);
  const trailer: Uint8Array =
    options?.digest === undefined
      ? digestHumanSkinArchive(payload)
      : options.digest(payload);
  if (trailer.byteLength !== 32)
    throw new Error(
      `encodeHumanSkin: digest hook returned ${trailer.byteLength} bytes, expected 32`,
    );
  bytes.set(trailer, offset);
  if (onSubStage !== undefined) {
    onSubStage({
      stage: "encode",
      subStage: "digest",
      milliseconds: performance.now() - tDigest,
      counts: {
        hashedBytes: offset,
        sha256Blocks: Math.floor(offset / 64),
      },
    });
  }
  return bytes;
}

/** The body's skin with its influences and correctives in their stored form. */
function storeSkin({
  skin,
  positions,
}: IAutoMovieMesh): IHumanStoredSkin["bodyMesh"]["skin"] {
  if (skin === null) return null;
  const { boneIndices, weights, correctives, ...rest }: IAutoMovieMeshSkin =
    skin;
  return {
    ...rest,
    ...storeHumanSkinRows(boneIndices, weights, rest.influences ?? 4),
    ...(correctives === undefined
      ? {}
      : {
          correctives: storeHumanSkinCorrectives(
            correctives,
            positions.length / 3,
          ),
        }),
  };
}

interface IPlannedTensor {
  field: ArrayLike<number | null>;
  dtype: IHumanSkinTensor["dtype"];
  length: number;
  encoding?: IHumanSkinTensorEncoding;
  count?: number;
  nullable?: boolean;
}

/** Pick the narrowest lossless wire representation for one tensorized field. */
function planTensor(
  key: string,
  baseType: IHumanSkinTensor["dtype"],
  field: ArrayLike<number | null>,
  isMeshNormals: boolean,
  isMorphPositions: boolean,
  isMorphNormals: boolean,
  remainingIndices: number,
  remainingSteps: number,
): IPlannedTensor {
  const length: number = field.length;
  if (
    key === "coordinates" &&
    baseType === "F64" &&
    field instanceof Float64Array
  ) {
    const packed = packHumanSkinChart(field);
    if (packed !== null)
      return { field: packed, dtype: "U8", length: packed.length, encoding: "f64-chart", count: length };
  }
  if ((isMorphPositions || isMorphNormals) && length <= remainingSteps) {
    const packed: Uint8Array | null = packHumanSkinSteps(
      field,
      skinShapeSteps(isMorphPositions ? "positions" : "normals"),
    );
    if (packed !== null)
      return { field: packed, dtype: "U8", length: packed.length, encoding: "step-planes", count: length };
  }
  if (key === "positions" && baseType === "F32") {
    const packed = packHumanSkinPositions(field);
    if (packed !== null)
      return { field: packed, dtype: "U8", length: packed.length, encoding: "f32-planes", count: length };
  }
  if (key === "boneIndices" && fitsUnsignedRange(field, 255))
    return { field, dtype: "U8", length };
  if (key === "indices" && fitsUnsignedRange(field, 65535))
    return { field, dtype: "U16", length };
  if (key === "indices" && length <= remainingIndices) {
    const packed = packHumanSkinIndices(field);
    if (packed !== null)
      return { field: packed, dtype: "U8", length: packed.length, encoding: "u32-deltas", count: length };
  }
  if (key === "weights" && fitsUnitInterval(field))
    return { field, dtype: "U16", length, encoding: "u16-norm" };
  if (key === "colors" && length % 3 === 0) {
    let inUnit: boolean = true;
    let nonWhite: number = 0;
    for (let i: number = 0; i < length; i += 3) {
      const r: number | null = field[i]!;
      const g: number | null = field[i + 1]!;
      const b: number | null = field[i + 2]!;
      if (
        r === null ||
        g === null ||
        b === null ||
        r < 0 ||
        r > 1 ||
        g < 0 ||
        g > 1 ||
        b < 0 ||
        b > 1
      ) {
        inUnit = false;
        break;
      }
      if (r !== 1 || g !== 1 || b !== 1) ++nonWhite;
    }
    if (inUnit) {
      if (nonWhite * 8 < length)
        return {
          field,
          dtype: "U8",
          length: nonWhite * 8,
          encoding: "sparse-u8-rgb",
          count: length,
        };
      return { field, dtype: "U8", length, encoding: "u8-norm" };
    }
  }
  if (key === "normals") {
    if (isMeshNormals && length % 3 === 0 && allUnitNormals(field))
      return {
        field,
        dtype: "I16",
        length: (length / 3) * 2,
        encoding: "oct16",
      };
    if (isMorphNormals && fitsBounded(field, 2))
      return { field, dtype: "I16", length, encoding: "snorm16-2" };
  }
  return {
    field,
    dtype: baseType,
    length,
    ...(key === "vertices" ? { nullable: true } : {}),
  };
}

function fitsUnsignedRange(
  field: ArrayLike<number | null>,
  maximum: number,
): boolean {
  if (field instanceof Uint8Array && maximum >= 255) return true;
  if (field instanceof Uint16Array && maximum >= 65535) return true;
  for (let i: number = 0; i < field.length; ++i) {
    const value: number | null = field[i]!;
    if (
      value === null ||
      (value | 0) !== value ||
      value < 0 ||
      value > maximum
    )
      return false;
  }
  return true;
}

function fitsUnitInterval(field: ArrayLike<number | null>): boolean {
  for (let i: number = 0; i < field.length; ++i) {
    const value: number | null = field[i]!;
    if (value === null || value < 0 || value > 1) return false;
  }
  return true;
}

function fitsBounded(
  field: ArrayLike<number | null>,
  bound: number,
): boolean {
  for (let i: number = 0; i < field.length; ++i) {
    const value: number | null = field[i]!;
    if (value === null || Math.abs(value) > bound) return false;
  }
  return true;
}

function allUnitNormals(field: ArrayLike<number | null>): boolean {
  for (let i: number = 0; i < field.length; i += 3) {
    const x: number = field[i] as number;
    const y: number = field[i + 1] as number;
    const z: number = field[i + 2] as number;
    const len2: number = x * x + y * y + z * z;
    if (len2 >= 0.99980002 && len2 <= 1.00019998) continue;
    if (Math.abs(Math.hypot(x, y, z) - 1) > 1e-4) return false;
  }
  return true;
}

/**
 * Build a shallow encoding view of a mesh that substitutes unmaterialized
 * `PREPARED_MESH_BUFFERS` typed arrays directly, preserving exact own-key
 * order while keeping the caller's lazy boxing getters uninvoked.
 */
function unwrapMeshForEncode(mesh: IAutoMovieMesh): IAutoMovieMesh {
  const buffers: IPreparedMeshBuffers | undefined =
    readPreparedMeshBuffers(mesh);
  if (buffers === undefined) return mesh;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(mesh)) {
    const typed: Float32Array | Uint16Array | Uint32Array | undefined =
      key === "positions" ||
      key === "normals" ||
      key === "uvs" ||
      key === "colors" ||
      key === "reliefWeights" ||
      key === "indices"
        ? buffers[key]
        : undefined;
    out[key] =
      typed !== undefined
        ? typed
        : (mesh as unknown as Record<string, unknown>)[key];
  }
  return out as unknown as IAutoMovieMesh;
}

/** Whether the in-memory array already stores exactly this dtype's bytes. */
function copiesMatching(
  dtype: IHumanSkinTensor["dtype"],
  field: ArrayLike<number | null>,
): boolean {
  switch (dtype) {
    case "F64":
      return field instanceof Float64Array;
    case "F32":
      return field instanceof Float32Array;
    case "I32":
      return field instanceof Int32Array;
    case "U32":
      return field instanceof Uint32Array;
    case "U16":
      return field instanceof Uint16Array;
    case "I16":
      return field instanceof Int16Array;
    case "U8":
      return field instanceof Uint8Array;
    case "I8":
      return field instanceof Int8Array;
  }
}
