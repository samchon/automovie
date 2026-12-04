import type { IAutoMovieHumanConicLoft, IAutoMovieHumanF1Placement } from "@automovie/interface";

import { REFERENCE } from "./REFERENCE";
import { repose } from "./repose";

export function place(
  family: IAutoMovieHumanConicLoft.IFamily,
  at: IAutoMovieHumanF1Placement.IFrames = REFERENCE,
): IAutoMovieHumanConicLoft.IFamily {
  return repose(family, at).family;
}
