import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigRoomOperations,
} from "@automovie/geometry";
import type { IAutoMovieRigJointBall } from "@automovie/interface";

import { controlRange } from "./controlRange";

/** Bound a measured swing over the disk enclosing both coordinates' control box. */
export function encloseBorder(
  ball: IAutoMovieRigJointBall,
  x: readonly number[],
  y: readonly number[],
): AutoMovieGeometryRigRoomOperations.IBorderRoom {
  const [left, right] = controlRange(x);
  const [low, high] = controlRange(y);
  return AutoMovieGeometryRigRoomOperations.borderAround(
    ball,
    (left + right) / 2,
    (low + high) / 2,
    AutoMovieGeometryMath.hypot(right - left, high - low) / 2,
  )!;
}
