import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWardrobeFootprint } from "../IWardrobeFootprint";
import type { IPlacedSegment } from "./IPlacedSegment";
import type { IPreparedShape } from "./IPreparedShape";

/**
 * Prepare the placed segments' colliders' exact bounds with the frame turned.
 */
export function prepareBounds(
  parts: readonly IPlacedSegment[],
): (turn: IAutoMovieQuaternion) => IWardrobeFootprint {
  return (turn: IAutoMovieQuaternion): IWardrobeFootprint => {
    const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
    const max: IAutoMovieVector3 = {
      x: -Infinity,
      y: -Infinity,
      z: -Infinity,
    };
    for (const { pose, shapes } of parts) {
      if (shapes.length === 0) continue;
      const turned: IAutoMovieRigidTransform = {
        position: AutoMovieEngineQuaternion.rotateVector(turn, pose.position),
        rotation: AutoMovieEngineQuaternion.multiply(turn, pose.rotation),
      };
      for (const { bounds } of shapes) {
        const box: ReturnType<IPreparedShape["bounds"]> = bounds(turned);
        min.x = Math.min(min.x, box.min.x);
        min.y = Math.min(min.y, box.min.y);
        min.z = Math.min(min.z, box.min.z);
        max.x = Math.max(max.x, box.max.x);
        max.y = Math.max(max.y, box.max.y);
        max.z = Math.max(max.z, box.max.z);
      }
    }
    return { min, max };
  };
}
