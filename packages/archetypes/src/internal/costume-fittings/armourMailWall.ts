import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeDensity } from "../../core/AutoMovieArchetypeDensity";
import { ARMOUR_PROFILE_TORSO } from "./ARMOUR_PROFILE_TORSO";
import { refuseArmourProfile } from "./refuseArmourProfile";

/**
 * The shirt's torso/neck/side/sleeve coverage is shared with torsoArmourCells.
 */
export function armourMailWall(
  size: IAutoMovieVector3,
  spread: number,
  mass: number,
  fitted: boolean,
): number {
  const breadth: number = fitted
    ? size.x
    : size.x * ARMOUR_PROFILE_TORSO.breadthShare;
  const depth: number = size.z;
  const sleeve: number = (spread - breadth) / 2;
  const widthRate: number = fitted ? 2 : 0;
  const depthRate: number = fitted ? 0 : -2;
  const frontHeight: number =
    size.y * (1 - ARMOUR_PROFILE_TORSO.neckBreadthShare * ARMOUR_PROFILE_TORSO.neckHeightShare);
  const sleeveHeight: number = size.y * ARMOUR_PROFILE_TORSO.sleeveHeightShare;
  const sideHeight: number = size.y - sleeveHeight;
  const a: number =
    2 * breadth * frontHeight +
    2 * sideHeight * depth +
    4 * sleeve * sleeveHeight +
    4 * sleeve * depth;
  const b: number =
    2 * widthRate * frontHeight +
    2 * sideHeight * depthRate -
    2 * widthRate * sleeveHeight +
    4 * sleeve * depthRate -
    2 * widthRate * depth;
  const volume: number = mass / AutoMovieArchetypeDensity.STEEL;
  // A negative discriminant leaves the mass no wall at this coverage.
  const discriminant: number = a * a + 4 * b * volume;
  const wall: number | null =
    discriminant < 0 ? null : (2 * volume) / (a + Math.sqrt(discriminant));
  if (
    wall === null ||
    wall <= 0 ||
    sleeve <= 0 ||
    wall >= sleeveHeight / 2 ||
    (!fitted && 2 * wall >= Math.min(breadth, depth)) ||
    (fitted && breadth + 2 * wall >= spread)
  )
    refuseArmourProfile(
      "mail",
      "the record mass at the declared steel density cannot fit this shirt coverage with a positive cavity and sleeve opening",
    );
  return wall;
}
