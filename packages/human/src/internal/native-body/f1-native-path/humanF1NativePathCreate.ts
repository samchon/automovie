import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import type { AutoMovieHumanMaterialPath } from "../../../generation/AutoMovieHumanMaterialPath";
import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanMaterialPathCreate } from "../../kinematics/material-path/humanMaterialPathCreate";
import { humanMaterialPathMap } from "../../kinematics/material-path/humanMaterialPathMap";

/**
 * A family's path at the person in the reference's material stations.
 *
 * @param prior The reference family, whose path defines the material stations.
 * @param placed The same family placed on the person's chain: its centres at the person, its turns' half lengths keeping their set-backs.
 * @param hold The root its host owns (`AutoMovieHumanMaterialPath.IHold`); absent, the first run stretches from its first centre.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The placed path composed with the twice differentiable material map of its runs; a length changes the path alone.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One map and one composition.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No knot, window or site is mapped; refusals of the map and the path are passed on.
 * @evidence contracts/development/implementation.md#efficient-algorithms Two path preparations and one small tridiagonal solve per family.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Unchanged runs borrow the placed path itself.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The returned path retains the placed path and its map.
 * @evidence contracts/development/common.md#meaningful-documentation Names both families' roles and the identity case.
 */
export function humanF1NativePathCreate(prior: IAutoMovieHumanConicLoft.IFamily, placed: IAutoMovieHumanConicLoft.IFamily, hold?: AutoMovieHumanMaterialPath.IHold): IAutoMovieViewAxis.IAxis {
  return humanMaterialPathCreate(
    humanConicLoftAxis(placed),
    humanMaterialPathMap(prior, placed, hold),
  );
}
