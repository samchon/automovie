import type { IGltfTextureInfo } from "./IGltfTextureInfo";
import type { IGltfUvBinding } from "./IGltfUvBinding";

/** A texture of a material, whose set is numbered once all of its textures are known. */
export interface IGltfReading {
  /** The texture entry, whose number is still open. */
  readonly texture: IGltfTextureInfo & { texCoord?: number };

  /** The coordinates that it reads. */
  readonly binding: IGltfUvBinding;
}
