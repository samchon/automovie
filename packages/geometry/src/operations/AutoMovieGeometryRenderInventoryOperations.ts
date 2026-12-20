import type { IPreparedMeshBuffers as internalIPreparedMeshBuffers } from "../internal/render-inventory/IPreparedMeshBuffers";
import { memoizeRenderModelCost as internalMemoizeRenderModelCost } from "../internal/render-inventory/memoizeRenderModelCost";
import { readPreparedMeshBuffers as internalReadPreparedMeshBuffers } from "../internal/render-inventory/readPreparedMeshBuffers";
import { measureRenderModel as internalMeasureRenderModel } from "../internal/render-inventory/measureRenderModel";
import { readTextureFormatBytes as internalReadTextureFormatBytes } from "../internal/render-inventory/readTextureFormatBytes";

/** Shared render inventory operations. */
export namespace AutoMovieGeometryRenderInventoryOperations {
  export const readTextureFormatBytes = internalReadTextureFormatBytes;
  export const measureRenderModel = internalMeasureRenderModel;
  export const readPreparedMeshBuffers = internalReadPreparedMeshBuffers;
  export const memoizeRenderModelCost = internalMemoizeRenderModelCost;
  export type IPreparedMeshBuffers = internalIPreparedMeshBuffers;
}
