import "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { StorageConstructionData } from "./StorageConstructionData";

/**
 * A rectangle's corners in a stack-top's plane, centred.
 * Parameter width: Along `X`, metres.
 * Parameter depth: Along `Z`, metres.
 * Returns: Four corners.
 */
export function rectangleStorageConstruction(width: number, depth: number): IAutoMovieVector3[] {
  return [
    StorageConstructionData.v(-width / 2, 0, -depth / 2),
    StorageConstructionData.v(width / 2, 0, -depth / 2),
    StorageConstructionData.v(width / 2, 0, depth / 2),
    StorageConstructionData.v(-width / 2, 0, depth / 2),
  ];
}
