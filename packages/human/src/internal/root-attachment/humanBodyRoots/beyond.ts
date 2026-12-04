import type { IAutoMovieHumanBodyRoots } from "@automovie/interface";

import { station } from "./station";

export function beyond(
  loop: IAutoMovieHumanBodyRoots.BeyondLoop,
  s: number,
  t: number,
  toward: number,
): boolean {
  return toward * (s - station(loop, t)) > 0;
}
