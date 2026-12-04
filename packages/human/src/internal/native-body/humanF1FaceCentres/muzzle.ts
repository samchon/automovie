import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";
import { AutoMovieHumanF1FacePriors } from "../../../generation/AutoMovieHumanF1FacePriors";

import type { IMuzzle } from "./IMuzzle";
import { sub } from "./sub";
import { dot } from "./dot";
import { along } from "./along";
import { unit } from "./unit";
import { fromZX } from "./fromZX";

export function muzzle(stomion: AutoMovieVector3Tuple, cheilion: AutoMovieVector3Tuple, forward: AutoMovieVector3Tuple, lateral: AutoMovieVector3Tuple): IMuzzle {
  const X: AutoMovieVector3Tuple = unit(forward);
  const frame: IAutoMovieHumanSegmentFrame = fromZX(
    along(stomion, X, -AutoMovieHumanF1FacePriors.LIP_MARGIN_TISSUE_MM),
    along(lateral, X, -dot(lateral, X)),
    X,
  );
  return { frame, half: dot(sub(cheilion, stomion), frame.axes[2]) };
}
