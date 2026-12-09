import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanFaceMuzzle } from "../../head/face-centres/IHumanFaceMuzzle";
import { humanFaceCentresMuzzle } from "../../head/face-centres/humanFaceCentresMuzzle";

/** Thin delegate to {@link humanFaceCentresMuzzle} for `kinematics/f1-frames`. */
export function humanF1FaceCentresMuzzle(
  stomion: AutoMovieVector3Tuple,
  cheilion: AutoMovieVector3Tuple,
  forward: AutoMovieVector3Tuple,
  lateral: AutoMovieVector3Tuple,
  lipMarginTissueMm?: number,
): IHumanFaceMuzzle {
  return humanFaceCentresMuzzle(
    stomion,
    cheilion,
    forward,
    lateral,
    lipMarginTissueMm,
  );
}
