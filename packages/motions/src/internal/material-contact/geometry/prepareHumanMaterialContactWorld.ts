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
 * Place a local point on a displayed face.
 */
export function prepareHumanMaterialContactWorld(
  face: IHumanMaterialContactFace,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const origin: IAutoMovieVector3 = face.frame.position;
  const turn: IAutoMovieQuaternion = face.frame.rotation;
  return (point: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      origin,
      AutoMovieEngineQuaternion.rotateVector(turn, point),
    );
}
