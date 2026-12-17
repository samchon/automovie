import { GLTF_LITTLE_ENDIAN } from "./GLTF_LITTLE_ENDIAN";
import type { IGltfStream } from "./IGltfStream";

/** Write into a zero-initialized glTF buffer, leaving each alignment gap zero. */
export function writeGltfStreams(
  bytes: Uint8Array,
  streams: readonly IGltfStream[],
): void {
  const aligned: boolean = GLTF_LITTLE_ENDIAN && bytes.byteOffset % 4 === 0;
  let shorts: Uint16Array | undefined;
  let integers: Uint32Array | undefined;
  let floats: Float32Array | undefined;
  let view: DataView | undefined;
  for (const { offset, component, values } of streams) {
    if (component === 5121) {
      bytes.set(values, offset);
      continue;
    }
    // The planner has already refused non-finite FLOATs. Copying the
    // finite binary32 bits preserves signed zeros and subnormals. Bound each
    // view to the BIN slice, even when the final stream ends on an odd byte.
    if (aligned && offset % 4 === 0) {
      if (component === 5123) {
        shorts ??=
          new Uint16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.length / 2));
        shorts.set(values, offset / 2);
      } else if (component === 5125) {
        integers ??=
          new Uint32Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.length / 4));
        integers.set(values, offset / 4);
      } else {
        floats ??=
          new Float32Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.length / 4));
        floats.set(values, offset / 4);
      }
      continue;
    }
    view ??= new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    switch (component) {
      case 5123:
        for (let i: number = 0; i < values.length; ++i)
          view.setUint16(offset + i * 2, values[i]!, true);
        break;
      case 5125:
        for (let i: number = 0; i < values.length; ++i)
          view.setUint32(offset + i * 4, values[i]!, true);
        break;
      case 5126:
        for (let i: number = 0; i < values.length; ++i)
          view.setFloat32(offset + i * 4, values[i]!, true);
        break;
    }
  }
}
