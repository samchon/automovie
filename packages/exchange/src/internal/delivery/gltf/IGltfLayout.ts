import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfStream } from "./IGltfStream";

/** Final byte layout. No destination buffer has been allocated. */
export interface IGltfLayout {
  /** Container format. */
  readonly format: "gltf" | "glb";
  /** UTF-8 metadata before GLB space padding. */
  readonly json: Uint8Array<ArrayBuffer>;
  /** Byte count of all delivery files. */
  readonly total: number;
  /** Binary bytes excluding terminal alignment padding. */
  readonly binary: number;
  /** Binary writes ordered by offset. */
  readonly streams: readonly IGltfStream[];
  /** External images for JSON delivery. */
  readonly images: IGltfAsset["images"];
}
