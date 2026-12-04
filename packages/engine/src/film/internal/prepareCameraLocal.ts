import type {
  IAutoMovieResolvedCamera,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/* Bring world positions into one resolved camera's frame. */
export function prepareCameraLocal(
  camera: IAutoMovieResolvedCamera,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const inverse = AutoMovieEngineQuaternion.inverse(camera.rotation);
  return (point): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, camera.position),
    );
}
