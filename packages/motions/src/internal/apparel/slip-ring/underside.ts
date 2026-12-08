import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Face } from "./Face";

/**
 * Choose the local forearm face whose normal is closest to down. Only the
 * face id is fixed at entry, so the palm continues to follow the forearm.
 */
export function underside(rotation: IAutoMovieQuaternion): Face {
  function height(axis: IAutoMovieVector3): number {
    return AutoMovieEngineQuaternion.rotateVector(rotation, axis).y;
  }
  const front: number = height({ x: 0, y: 0, z: 1 });
  const back: number = height({ x: 0, y: 0, z: -1 });
  const left: number = height({ x: 1, y: 0, z: 0 });
  const right: number = height({ x: -1, y: 0, z: 0 });
  // The first of the lowest, in this order.
  const lowest: number = Math.min(front, back, left, right);
  return lowest === back && back < front
    ? "back"
    : lowest === left && left < front
      ? "left"
      : lowest === right && right < front
        ? "right"
        : "front";
}
