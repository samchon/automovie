import type {
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/**
 * Prepare the inverse of a composite tensor through its principal frame. The
 * first rotation returns an exclusively owned local vector, so dividing it in
 * place preserves each component's arithmetic without another record.
 */
export function prepareInverseTensor(
  frame: IAutoMoviePrincipalTensorFrame,
): (vector: IAutoMovieVector3) => IAutoMovieVector3 {
  const { rotation, moments }: IAutoMoviePrincipalTensorFrame = frame;
  const back: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.inverse(rotation);
  return (vector: IAutoMovieVector3): IAutoMovieVector3 => {
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      back,
      vector,
    );
    local.x /= moments.x;
    local.y /= moments.y;
    local.z /= moments.z;
    return AutoMovieEngineQuaternion.rotateVector(rotation, local);
  };
}
