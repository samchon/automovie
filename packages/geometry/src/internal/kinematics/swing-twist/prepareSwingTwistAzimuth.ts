import type {
  IAutoMovieSwingTwistBasis,
  IAutoMovieVector3,
} from "@automovie/interface";

import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import { dot } from "../../vectors/vector3";

export function prepareSwingTwistAzimuth(
  basis: IAutoMovieSwingTwistBasis.IBasis,
): (direction: IAutoMovieVector3) => number {
  return (direction: IAutoMovieVector3): number =>
    Math.atan2(
      dot(direction, basis.e2),
      dot(direction, basis.e1),
    ) * RAD2DEG;
}
