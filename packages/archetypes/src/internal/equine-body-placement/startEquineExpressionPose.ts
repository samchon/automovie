import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The end of a part's local -Y from which it hangs: a bar's start, a plate's
 * root; a part with no height hangs from its centre.
 * @param part The part, read for its shape.
 * @param frame The part's current frame.
 * @returns The hanging point, in the frame's parent space.
 */
export function startEquineExpressionPose(
  part: IAutoMovieModelPart,
  frame: IAutoMovieTransform,
): IAutoMovieVector3 {
  const geometry: IAutoMovieModelPart["geometry"] = part.geometry;
  const length: number =
    geometry.type === "primitive" &&
    (geometry.shape.type === "box" ||
      geometry.shape.type === "cylinder" ||
      geometry.shape.type === "capsule")
      ? geometry.shape.height
      : 0;
  return AutoMovieEngineVector3.subtract(
    frame.translation,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: length / 2,
      z: 0,
    }),
  );
}
