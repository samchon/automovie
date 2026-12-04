import type { IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkFeatures, IAutoMovieHumanTrunkSection, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanGlutealRelief } from "../../../generation/AutoMovieHumanGlutealRelief";
import { AutoMovieHumanTrunkRing } from "../../../generation/AutoMovieHumanTrunkRing";

import { phaseAt } from "./phaseAt";
import { baseSurface } from "./baseSurface";
import { glutealDome } from "./glutealDome";

export function buttocks(
  col: IAutoMovieHumanTrunkColumn.IColumn,
  sites: IAutoMovieHumanTrunkFeatures.ISites,
): IAutoMovieLoftRelief[] {
  const s: IAutoMovieHumanTrunkSection = col.at(sites.buttock);
  const controls: number[] = AutoMovieHumanTrunkRing.controls(s);

  return AutoMovieHumanGlutealRelief.create({
    dome: glutealDome(col, sites),
    base: baseSurface(col),
    phaseOf: (z: number): number =>
      phaseAt(controls, "back", Math.min(0.97 * s.width, Math.max(0, z))),
  });
}
