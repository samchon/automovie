import {
  IAutoMovieVector3,
  type IAutoMovieReferenceGround,
} from "@automovie/interface";

import { dot } from "../vectors/vector3/dot";
import { normalize } from "../vectors/vector3/normalize";

export function isSkyward(
  direction: IAutoMovieVector3,
  ground: IAutoMovieReferenceGround,
): boolean {
  return dot(direction, normalize(ground.up)) > 0;
}
