import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import type { IPrepared } from "./IPrepared";

export function shift(
  prepared: IPrepared,
  lambda: number,
  axis: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return lambda === 1
    ? [0, 0, 0]
    : AutoMovieHumanSegmentFrame.scale(
        AutoMovieHumanSegmentFrame.unit(axis),
        -(lambda - 1) * prepared.anchor,
      );
}
