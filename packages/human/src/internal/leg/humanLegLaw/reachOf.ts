import type { IAutoMovieHumanLegLaw } from "@automovie/interface";

import { LAST_INTERIOR } from "./LAST_INTERIOR";

export function reachOf(family: IAutoMovieHumanLegLaw.IFamily): number {
  return (1 - LAST_INTERIOR) * family.length;
}
