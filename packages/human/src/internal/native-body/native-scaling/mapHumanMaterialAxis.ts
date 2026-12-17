import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import type { AutoMovieHumanMaterialPath } from "../../../generation/body/surface/AutoMovieHumanMaterialPath";
import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanMaterialPathCreate } from "../../kinematics/material-path/humanMaterialPathCreate";
import { humanMaterialPathMap } from "../../kinematics/material-path/humanMaterialPathMap";

/**
 * A family's path at the person in the reference's material stations.
 *
 * @param prior The reference family, whose path defines the material stations.
 * @param placed The same family placed on the person's chain: its centres at the person, its turns' half lengths keeping their set-backs.
 * @param hold The root its host owns (`AutoMovieHumanMaterialPath.IHold`); absent, the first run stretches from its first centre.
 */
export function mapHumanMaterialAxis(
  prior: IAutoMovieHumanConicLoft.IFamily,
  placed: IAutoMovieHumanConicLoft.IFamily,
  hold?: AutoMovieHumanMaterialPath.IHold,
): IAutoMovieViewAxis.IAxis {
  return humanMaterialPathCreate(
    humanConicLoftAxis(placed),
    humanMaterialPathMap(prior, placed, hold),
  );
}
