import type {
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";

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
    AutoMovieCoreQuaternion.inverse(rotation);
  return (vector: IAutoMovieVector3): IAutoMovieVector3 => {
    const local: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      back,
      vector,
    );
    local.x /= moments.x;
    local.y /= moments.y;
    local.z /= moments.z;
    return AutoMovieCoreQuaternion.rotateVector(rotation, local);
  };
}
