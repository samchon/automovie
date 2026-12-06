import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";

/**
 * Place a world point in the displayed face's coordinate frame.
 */
export function prepareHumanMaterialContactLocal(
  face: IHumanMaterialContactFace,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    face.frame.rotation,
  );
  const origin: IAutoMovieVector3 = face.frame.position;
  return (point: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, origin),
    );
}
