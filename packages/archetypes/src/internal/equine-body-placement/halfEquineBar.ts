import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A placed bar's half length along its local +Y, in its parent's space: a
 * capsule's or a cylinder's half height, else the zero vector.
 * @param part A part with a transform.
 * @returns The half-length vector.
 */
export function halfEquineBar(part: IAutoMovieModelPart): IAutoMovieVector3 {
  const height: number =
    part.geometry.type === "primitive" &&
    (part.geometry.shape.type === "cylinder" ||
      part.geometry.shape.type === "capsule")
      ? part.geometry.shape.height
      : 0;
  return AutoMovieEngineQuaternion.rotateVector(part.transform!.rotation, {
    x: 0,
    y: height / 2,
    z: 0,
  });
}
