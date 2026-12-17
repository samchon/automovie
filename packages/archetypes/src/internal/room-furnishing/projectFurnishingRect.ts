import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFurnishingRectRect } from "./IFurnishingRectRect";

/**
 * Enclose the four corners of a yawed rectangle in the room frame.
 */
export function projectFurnishingRect(
  box: IFurnishingRectRect,
  rotation: IAutoMovieQuaternion,
): IFurnishingRectRect {
  const corners: IAutoMovieVector3[] = [];
  for (const x of [box.minX, box.maxX])
    for (const z of [box.minZ, box.maxZ])
      corners.push(
        AutoMovieCoreQuaternion.rotateVector(rotation, { x, y: 0, z }),
      );
  return {
    minX: Math.min(...corners.map((p: IAutoMovieVector3): number => p.x)),
    maxX: Math.max(...corners.map((p: IAutoMovieVector3): number => p.x)),
    minZ: Math.min(...corners.map((p: IAutoMovieVector3): number => p.z)),
    maxZ: Math.max(...corners.map((p: IAutoMovieVector3): number => p.z)),
  };
}
