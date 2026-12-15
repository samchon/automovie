import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { IPreparedTurn } from "./IPreparedTurn";

/** Prepare the line rotation, refusing coincident endpoints. */
export function turnRotation(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  angle: IPreparedTurn,
): IAutoMovieQuaternion {
  const line: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(to, from);
  const length: number = AutoMovieCoreVector3.length(line);
  if (length === 0)
    throw new RangeError(
      "a turn frame needs its from and to targets apart; fix: name two targets at different points",
    );
  return {
    x: (line.x / length) * angle.sine,
    y: (line.y / length) * angle.sine,
    z: (line.z / length) * angle.sine,
    w: angle.cosine,
  };
}
