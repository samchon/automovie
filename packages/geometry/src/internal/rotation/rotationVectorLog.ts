import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { vectorOfTurn } from "../rotation-vector/vectorOfTurn";

/** Read the shortest rotation vector in radians, either quaternion sign. */
export function rotationVectorLog(
  rotation: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  const vector: Float64Array = new Float64Array(3);
  vectorOfTurn(rotation.x, rotation.y, rotation.z, rotation.w, vector, 0);
  return { x: vector[0]!, y: vector[1]!, z: vector[2]! };
}
