import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IAbduction as IHumanForceTrunkAbduction } from "./IAbduction";

/** Read how far a trunk bone can bend toward one side, degrees. */
export function reach(abduction: IHumanForceTrunkAbduction, side: AutoMovieHumanSide): number {
  return side === "left" ? Math.abs(abduction.min) : Math.abs(abduction.max);
}
