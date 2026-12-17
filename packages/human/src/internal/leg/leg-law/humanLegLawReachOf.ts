import type { IAutoMovieHumanLegLaw } from "@automovie/interface";

import { HUMAN_LEG_LAW_LAST_INTERIOR } from "./HUMAN_LEG_LAW_LAST_INTERIOR";

/** Reach under the crotch ring over which the leg hands over to it. */
export function humanLegLawReachOf(
  family: IAutoMovieHumanLegLaw.IFamily,
): number {
  return (1 - HUMAN_LEG_LAW_LAST_INTERIOR) * family.length;
}
