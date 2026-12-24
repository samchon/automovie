import { GLB_MAGIC } from "./GLB_MAGIC";
import type { IParsedContainer } from "./IParsedContainer";
import { decodeGlb } from "./decodeGlb";
import { decodeJson } from "./decodeJson";

/** Decodes GLB bytes by their magic value and anything else as glTF JSON. */
export function readGltfContainer(bytes: Uint8Array): IParsedContainer {
  const binary: boolean =
    bytes.byteLength >= 4 &&
    new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(
      0,
      true,
    ) === GLB_MAGIC;
  return binary
    ? decodeGlb(bytes)
    : { json: decodeJson(bytes), format: "gltf", bin: null };
}
