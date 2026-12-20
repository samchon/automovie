import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveHierarchyFrame64,
} from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";

/**
 * Rotate a bone-frame direction into the world.
 *
 * Throws for an unknown bone.
 */
export function readCurveParentDirection(
  frames: Map<string, IAutoMovieCurveHierarchyFrame64>,
  bone: string,
  vector: Readonly<AutoMovieVector3Tuple>,
): Readonly<AutoMovieVector3Tuple> {
  const frame: IAutoMovieCurveHierarchyFrame64 | undefined =
    frames.get(bone);
  if (frame === undefined) throw new Error("Unknown bone");
  const direction: AutoMovieVector3Tuple = [
    AutoMovieGeometrySolidVector.dot(frame.rotation[0], vector),
    AutoMovieGeometrySolidVector.dot(frame.rotation[1], vector),
    AutoMovieGeometrySolidVector.dot(frame.rotation[2], vector),
  ];
  return direction;
}
