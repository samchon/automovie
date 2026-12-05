import type { IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

import type { IHarmonic } from "./IHarmonic";
import type { IEffectorHarmonic } from "./IEffectorHarmonic";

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
      : forAxis(AutoMovieEngineQuaternion.rotateVector(placed, local));
}
