import type { IParsedContainer } from "../../gltf/container/IParsedContainer";
import { GLB_MAGIC } from "../../gltf/container/GLB_MAGIC";
import { decodeGlb } from "../../gltf/container/decodeGlb";
import { decodeJson } from "../../gltf/container/decodeJson";

/** Decodes GLB bytes by their magic value and anything else as glTF JSON. */
export function readGltfMotionContainer(bytes: Uint8Array): IParsedContainer {
  const binary: boolean =
    bytes.byteLength >= 4 &&
    new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(
      0,
      true,
    ) === GLB_MAGIC;
  return binary
    ? decodeGlb(bytes, false)
    : { json: decodeJson(bytes), format: "gltf", bin: null };
}
