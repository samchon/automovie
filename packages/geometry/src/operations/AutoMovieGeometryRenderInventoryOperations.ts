import type { IPreparedMeshBuffers as internalIPreparedMeshBuffers } from "../internal/render-inventory/IPreparedMeshBuffers";
import { MESH_MEMBERS as internalMESH_MEMBERS } from "../internal/render-inventory/MESH_MEMBERS";
import { MESH_STREAM_NAMES as internalMESH_STREAM_NAMES } from "../internal/render-inventory/MESH_STREAM_NAMES";
import type { MeshStreamName as internalMeshStreamName } from "../internal/render-inventory/MeshStreamName";
import { measureRenderModel as internalMeasureRenderModel } from "../internal/render-inventory/measureRenderModel";
import { memoizeRenderModelCost as internalMemoizeRenderModelCost } from "../internal/render-inventory/memoizeRenderModelCost";
import { readPreparedMeshBuffers as internalReadPreparedMeshBuffers } from "../internal/render-inventory/readPreparedMeshBuffers";
import { readTextureFormatBytes as internalReadTextureFormatBytes } from "../internal/render-inventory/readTextureFormatBytes";

/** Shared render inventory operations. */
export namespace AutoMovieGeometryRenderInventoryOperations {
  export const readTextureFormatBytes = internalReadTextureFormatBytes;
  export const measureRenderModel = internalMeasureRenderModel;
  export const readPreparedMeshBuffers = internalReadPreparedMeshBuffers;
  export const memoizeRenderModelCost = internalMemoizeRenderModelCost;
  export type IPreparedMeshBuffers = internalIPreparedMeshBuffers;
  export const MESH_MEMBERS = internalMESH_MEMBERS;
  export const MESH_STREAM_NAMES = internalMESH_STREAM_NAMES;
  export type MeshStreamName = internalMeshStreamName;
}
