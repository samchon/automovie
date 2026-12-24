import type { IAutoMovieFormationDesign } from "@automovie/interface";

import type { TellPopulation } from "./TellPopulation";
import { admitFormationHeroes } from "./admitFormationHeroes";
import { refusePopulation } from "./refusePopulation";
import { tellFormationRoom } from "./tellFormationRoom";

/** The formation as it can be placed. Without `tell` the first wrong hero throws. */
export function admitFormation(
  formation: IAutoMovieFormationDesign,
  tell?: TellPopulation,
): IAutoMovieFormationDesign {
  if (!(formation.count >= 1))
    throw new RangeError(`Formation "${formation.id}" has no member to place.`);
  if (tell !== undefined) tellFormationRoom(formation, tell);
  return {
    ...formation,
    heroOverrides: admitFormationHeroes(formation, tell ?? refusePopulation),
  };
}
