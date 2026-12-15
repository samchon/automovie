import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../../math/algebra/AutoMovieCoreQuaternion";

/** Rotate and scale a fixed local offset by the live frame. */
export function prepareOffset({
  x,
  y,
  z,
}: IAutoMovieVector3): (frame: IAutoMovieTransform) => IAutoMovieVector3 {
  return (frame: IAutoMovieTransform): IAutoMovieVector3 =>
    AutoMovieCoreQuaternion.rotateVector(frame.rotation, {
      x: x * frame.scale.x,
      y: y * frame.scale.y,
      z: z * frame.scale.z,
    });
}
