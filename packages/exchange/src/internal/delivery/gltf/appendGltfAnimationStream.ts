import type { IGltfBuffer } from "./IGltfBuffer";

/** Append an unbound tightly packed FLOAT stream. Only time has min and max. */
export function appendGltfAnimationStream(
  buffer: IGltfBuffer,
  values: Float32Array,
  type: "SCALAR" | "VEC3" | "VEC4",
  time: boolean,
): number {
  const offset: number = Math.ceil(buffer.length / 4) * 4;
  if (values.byteLength > buffer.limit - offset) return -1;
  const index: number = buffer.accessors.length;
  buffer.accessors.push({
    bufferView: buffer.views.length,
    componentType: 5126,
    type,
    count: values.length / (type === "VEC3" ? 3 : type === "VEC4" ? 4 : 1),
    ...(time ? { min: [values[0]!], max: [values[values.length - 1]!] } : {}),
  });
  buffer.views.push({
    buffer: 0,
    byteOffset: offset,
    byteLength: values.byteLength,
  });
  buffer.streams.push({ offset, component: 5126, values });
  buffer.length = offset + values.byteLength;
  return index;
}
