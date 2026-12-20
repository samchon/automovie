import { measureRenderTextureClosure as internalMeasureRenderTextureClosure } from "../internal/render-texture/measureRenderTextureClosure";
import { sumRenderTextureAllocations as internalSumRenderTextureAllocations } from "../internal/render-texture/sumRenderTextureAllocations";
import { surfaceFeedWidth as internalSurfaceFeedWidth } from "../internal/render-texture/surfaceFeedWidth";

/** Shared render texture operations. */
export namespace AutoMovieGeometryRenderTextureOperations {
  export const measureRenderTextureClosure = internalMeasureRenderTextureClosure;
  export const sumRenderTextureAllocations = internalSumRenderTextureAllocations;
  export const surfaceFeedWidth = internalSurfaceFeedWidth;
}
