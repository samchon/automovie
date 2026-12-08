import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { bearing } from "./bearing";
import { direction } from "./direction";

/** Read the direction a relief displaces along at a station and phase. */
export function along(
  relief: IAutoMovieLoftRelief,
  s: number,
  t: number,
): AutoMovieVector3Tuple {
  return relief.bearing === undefined
    ? direction(relief, t)[0]
    : bearing(relief, s, t)[0]!;
}
