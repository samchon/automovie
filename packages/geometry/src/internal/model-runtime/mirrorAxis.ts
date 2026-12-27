import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion";
import { dot } from "../vectors/vector3";

/**
 * The axis of a contact that runs the other way in its mirror image: the one of local X and
 * Z that crosses the plane more squarely. So `+Y`, which points out of a face or along a
 * bone, is always the image of `+Y`.
 */
export function mirrorAxis(
  frame: IAutoMovieTransform,
  normal: IAutoMovieVector3,
): "x" | "z" {
  const reach = (own: IAutoMovieVector3): number => Math.abs(
    dot(rotateVector(frame.rotation, own), normal),
  );
  return reach({ x: 1, y: 0, z: 0 }) >= reach({ x: 0, y: 0, z: 1 }) ? "x" : "z";
}
