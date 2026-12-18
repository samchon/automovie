import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** Where a frame's +Z points on the floor, radians about +Y from world +Z. */
export function readFloorHeading(rotation: IAutoMovieQuaternion): number {
  const ahead: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    rotation,
    AHEAD,
  );
  return Math.atan2(ahead.x, ahead.z);
}
