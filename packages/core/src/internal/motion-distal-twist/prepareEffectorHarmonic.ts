import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import type { IEffectorHarmonic } from "./IEffectorHarmonic";
import type { IHarmonic } from "./IHarmonic";

/** Read a fixed harmonic or place its direction in the current pose. */
export function prepareEffectorHarmonic(
  forAxis: (n: IAutoMovieVector3) => IHarmonic,
  local: IAutoMovieVector3,
  atRest: IAutoMovieVector3,
): IEffectorHarmonic {
  const fixed: IHarmonic = forAxis(atRest);
  return (placed?: IAutoMovieQuaternion): IHarmonic =>
    placed === undefined
      ? fixed
      : forAxis(AutoMovieCoreQuaternion.rotateVector(placed, local));
}
