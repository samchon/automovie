import type { IAutoMovieQuaternion } from "@automovie/interface";
import { prepareHumanContactFreedomHeld } from "../../contact-freedom/prepareHumanContactFreedomHeld";

import type { ISite as IHumanArmTrajectoryModelSite } from "../human-arm-trajectory-model/ISite";
import type { ILocated as IHumanArmTrajectoryPairsLocated } from "./ILocated";

/**
 * The rotation a site holds the hand to at a waypoint: the site's asked
 * rotation where it stands (`ILocated.rotation`, else the site's own),
 * turned by the hand's free turns (`HumanArmTrajectoryModel.ISite.freedom`,
 * `humanContactFreedomHeld`). None for a site that asks no rotation.
 * Parameter site: The site.
 * Returns: The reader of the rotation at the site as placed and the hand's
 * world rotation.
 */
export function prepareHeld(
  site: IHumanArmTrajectoryModelSite,
): (
  located: IHumanArmTrajectoryPairsLocated,
  hand: IAutoMovieQuaternion,
) => IAutoMovieQuaternion | undefined {
  const turned: ReturnType<typeof prepareHumanContactFreedomHeld> =
    prepareHumanContactFreedomHeld(site.freedom);
  return (
    located: IHumanArmTrajectoryPairsLocated,
    hand: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion | undefined => {
    const asked: IAutoMovieQuaternion | undefined =
      located.rotation ?? site.rotation;
    return asked === undefined ? undefined : turned(asked, hand);
  };
}
