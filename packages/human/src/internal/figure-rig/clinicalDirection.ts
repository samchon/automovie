import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanoidRestFrame } from "../../rom/AutoMovieHumanoidRestFrame";

/** The direction about which a joint turns as its clinical value rises. */
export function clinicalDirection(
  bone: AutoMovieHumanoidBone,
  name: AutoMovieClinicalAxis,
  basis: IAutoMovieJointAxes,
): IAutoMovieVector3 {
  const sign: number = AutoMovieHumanoidRestFrame[bone]?.[name]?.sign ?? 1;
  const { x, y, z } = AutoMovieGeometryVector3.normalize(basis[name]);
  // Adding 0 leaves no negative zero, which would be another content.
  return { x: sign * x + 0, y: sign * y + 0, z: sign * z + 0 };
}
