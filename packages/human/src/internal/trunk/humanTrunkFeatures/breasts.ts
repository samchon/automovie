import type { IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkFeatures, IAutoMovieHumanTrunkSection, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanBreastRelief } from "../../../generation/AutoMovieHumanBreastRelief";
import { AutoMovieHumanTrunkRing } from "../../../generation/AutoMovieHumanTrunkRing";

import { phaseAt } from "./phaseAt";
import { baseSurface } from "./baseSurface";
import { breastDome } from "./breastDome";

export function breasts(
  col: IAutoMovieHumanTrunkColumn.IColumn,
  sites: IAutoMovieHumanTrunkFeatures.ISites,
): IAutoMovieLoftRelief[] {
  const s: IAutoMovieHumanTrunkSection = col.at(sites.bust);
  const controls: number[] = AutoMovieHumanTrunkRing.controls(s);

  return AutoMovieHumanBreastRelief.create({
    dome: breastDome(col, sites),
    base: baseSurface(col),
    phaseOf: (z: number): number =>
      phaseAt(controls, "front", Math.min(0.97 * s.width, Math.max(0, z))),
  });
}
