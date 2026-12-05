import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IAbduction as IHumanForceTrunkAbduction } from "./IAbduction";

export function reach(abduction: IHumanForceTrunkAbduction, side: AutoMovieHumanSide): number {
  return side === "left" ? Math.abs(abduction.min) : Math.abs(abduction.max);
}
