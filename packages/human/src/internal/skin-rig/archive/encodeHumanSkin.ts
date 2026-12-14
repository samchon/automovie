import { AutoMovieCoreSha256DigestPattern } from "@automovie/core";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { IHumanSkinTensor } from "./IHumanSkinTensor";
import type { IHumanStoredSkin } from "./IHumanStoredSkin";
import { PREPARED_SKIN_VERSION } from "./PREPARED_SKIN_VERSION";
import { digestHumanSkinArchive } from "./digestHumanSkinArchive";
import { skinTensorElementSize } from "./skinTensorElementSize";
import { skinTensorType } from "./skinTensorType";

/**
 * The safetensors layout (safetensors/safetensors, README, Format), followed
 * by the raw SHA-256 of the entire file. The skin metadata refers to each
 * flat array by tensor name. Every tensor starts at a multiple of eight bytes
 * from the data start, so a decode can view each tensor in place whatever its
 * element size, and the zero padding keeps the byte stream deterministic.
 * A physical vertex of -1 is null.
 */
export function encodeHumanSkin(
  prepared: IAutoMovieHumanPreparedSkin,
  identity: string,
  maximumBytes: number,
): Uint8Array<ArrayBuffer> {
  if (!AutoMovieCoreSha256DigestPattern.test(identity))
    throw new Error("Invalid prepared skin identity");
  // Reject an impossible budget before visiting the skin. While collecting
  // fields the payload alone already gives a lower bound on archive size.
  const envelope: number = 8 + 32;
  if (!Number.isSafeInteger(maximumBytes) || maximumBytes < envelope)
    throw new Error("Prepared skin exceeds byte budget");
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
    model: {
      ...properties,
      parts: parts.map(
        ({ geometry: _geometry, ...part }: IAutoMovieModelPart): Omit<IAutoMovieModelPart, "geometry"> => part,
      ),
    },
  };
  const tensors: Record<string, IHumanSkinTensor> = {};
  const fields: Array<ArrayLike<number | null>> = [];
  let size: number = 0;
  const skin: string = JSON.stringify(stored, (key: string, value: unknown): unknown => {
    if (Object.is(value, -0)) return { negativeZero: true };
    if (!Array.isArray(value) && !ArrayBuffer.isView(value)) return value;
    const dtype: IHumanSkinTensor["dtype"] | null = skinTensorType(key);
    if (dtype === null) return value;
    const length: number = (value as ArrayLike<number>).length;
    const begin: number = size + ((8 - (size % 8)) % 8);
    size = begin + length * skinTensorElementSize(dtype);
    if (size + envelope > maximumBytes)
      throw new Error("Prepared skin exceeds byte budget");
    // Tensor names index fields in visitation order, as the decoder expects.
    const tensorName: string = `${key}.${fields.length}`;
    fields.push(value as ArrayLike<number | null>);
    tensors[tensorName] = {
      dtype,
      shape: [length],
      data_offsets: [begin, size],
    };
    return { tensor: tensorName };
  });
  const header: Uint8Array = new TextEncoder().encode(
    JSON.stringify({
      __metadata__: { version: String(PREPARED_SKIN_VERSION), identity, skin },
      ...tensors,
    }),
  );
  const length: number = 8 * Math.ceil(header.length / 8);
  const total: number = envelope + length + size;
  if (total > maximumBytes)
    throw new Error("Prepared skin exceeds byte budget");
  const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(total);
  const view: DataView = new DataView(bytes.buffer);
  view.setBigUint64(0, BigInt(length), true);
  bytes.set(header, 8);
  bytes.fill(0x20, 8 + header.length, 8 + length);
  let offset: number = 8 + length;
  let index: number = 0;
  for (const tensor of Object.values(tensors)) {
    const field: ArrayLike<number | null> = fields[index++]!;
    offset += (8 - (offset % 8)) % 8;
    const count: number = tensor.shape[0];
    // The fresh buffer starts zeroed, so alignment padding needs no write.
    // A matching typed array copies as one block; anything else writes per
    // element through the same little-endian layout.
    if (copiesMatching(tensor.dtype, field)) {
      const target: Uint8Array = new Uint8Array(
        bytes.buffer,
        offset,
        count * skinTensorElementSize(tensor.dtype),
      );
      target.set(
        new Uint8Array(
          (field as unknown as ArrayBufferView).buffer,
          (field as unknown as ArrayBufferView).byteOffset,
          count * skinTensorElementSize(tensor.dtype),
        ),
      );
      offset += count * skinTensorElementSize(tensor.dtype);
      continue;
    }
    for (let i: number = 0; i < count; ++i) {
      const value: number = field[i] ?? -1;
      switch (tensor.dtype) {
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
        case "I8":
          view.setInt8(offset, value);
          break;
      }
      offset += skinTensorElementSize(tensor.dtype);
    }
  }
  bytes.set(digestHumanSkinArchive(bytes.subarray(0, offset)), offset);
  return bytes;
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
    case "I8":
      return field instanceof Int8Array;
  }
}
