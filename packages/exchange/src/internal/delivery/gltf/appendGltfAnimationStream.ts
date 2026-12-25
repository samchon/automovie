import type { IGltfBuffer } from "./IGltfBuffer";

/** Append an unbound tightly packed FLOAT stream. Only time has min and max. */
export function appendGltfAnimationStream(
  buffer: IGltfBuffer,
  values: ArrayLike<number>,
  type: "SCALAR" | "VEC3" | "VEC4",
  time: boolean,
): number {
  const offset: number = Math.ceil(buffer.length / 4) * 4;
  const byteLength: number = values.length * Float32Array.BYTES_PER_ELEMENT;
  if (byteLength > buffer.limit - offset) return -1;
  const index: number = buffer.accessors.length;
  buffer.accessors.push({
    bufferView: buffer.views.length,
    componentType: 5126,
    type,
    count: values.length / (type === "VEC3" ? 3 : type === "VEC4" ? 4 : 1),
    ...(time ? { min: [Math.fround(values[0]!)], max: [Math.fround(values[values.length - 1]!)] } : {}),
  });
  buffer.views.push({
    buffer: 0,
    byteOffset: offset,
    byteLength,
  });
  buffer.streams.push({ offset, component: 5126, values });
  buffer.length = offset + byteLength;
  return index;
}
