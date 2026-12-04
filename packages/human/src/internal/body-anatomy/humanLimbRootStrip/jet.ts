import type { IAutoMovieHumanLimbRootStrip } from "@automovie/interface";

import { centralJet } from "./centralJet";

export function jet(
  at: IAutoMovieHumanLimbRootStrip.JetAt,
  run: number,
  step: number,
): IAutoMovieHumanLimbRootStrip.IJet {
  return centralJet(at(run), at(run - step), at(run + step), step);
}
