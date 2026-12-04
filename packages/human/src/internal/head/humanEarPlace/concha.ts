import type { IAutoMovieHumanEar } from "@automovie/interface";

import { CONCHA_ON_PROTRUSION } from "./CONCHA_ON_PROTRUSION";

export function concha(ear: IAutoMovieHumanEar): number {
  return CONCHA_ON_PROTRUSION * ear.protrusion;
}
