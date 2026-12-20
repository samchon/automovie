import type { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IEffectorHarmonic } from "./IEffectorHarmonic";

type IHarmonic = AutoMovieGeometryKinematicsOperations.IHarmonic;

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
      : forAxis(AutoMovieGeometryQuaternion.rotateVector(placed, local));
}
