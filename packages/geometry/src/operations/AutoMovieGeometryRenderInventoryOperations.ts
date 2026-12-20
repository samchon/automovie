import { readTextureFormatBytes as internalReadTextureFormatBytes } from "../internal/render-inventory/readTextureFormatBytes";

/** Shared render inventory operations. */
export namespace AutoMovieGeometryRenderInventoryOperations {
  export const readTextureFormatBytes = internalReadTextureFormatBytes;
}
