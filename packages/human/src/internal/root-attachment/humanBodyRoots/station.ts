import type { IAutoMovieHumanBodyRoots } from "@automovie/interface";

import { prepareStation } from "./prepareStation";

export function station(
  loop: IAutoMovieHumanBodyRoots.StationLoop,
  t: number,
): number {
  return prepareStation(loop)(t);
}
