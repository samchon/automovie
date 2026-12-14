import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A bar part's two ends: its centre less and plus half its height along its
 * own `+Y`.
 */
export function barEquineLibertyRows(
  part: IAutoMovieModelPart,
): readonly IAutoMovieVector3[] {
  const height: number =
    part.geometry.type === "primitive" &&
    (part.geometry.shape.type === "capsule" ||
      part.geometry.shape.type === "cylinder")
      ? part.geometry.shape.height
      : 0;
  const half: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    part.transform!.rotation,
    { x: 0, y: height / 2, z: 0 },
  );
  return [
    AutoMovieCoreVector3.subtract(part.transform!.translation, half),
    AutoMovieCoreVector3.add(part.transform!.translation, half),
  ];
}
