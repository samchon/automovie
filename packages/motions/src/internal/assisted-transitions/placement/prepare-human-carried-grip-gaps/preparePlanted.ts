import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type {
  IHumanCarriedGripGapsPlantedContact,
} from "../../IHumanCarriedGripGapsPlantedContact";
import type {
  IHumanCarriedCouplingFitRead,
} from "../IHumanCarriedCouplingFitRead";
import {
  prepareHumanCarriedCouplingPoseRegion,
} from "../prepareHumanCarriedCouplingPoseRegion";
import type { Gaps } from "./Gaps";

/**
 * Prepare a planted contact's height past its own, above and below.
 */
export function preparePlanted(
  borne: IAutoMovieMotionHumanBody,
  planted: IHumanCarriedGripGapsPlantedContact,
): Gaps {
  const region: ReturnType<typeof prepareHumanCarriedCouplingPoseRegion> =
    prepareHumanCarriedCouplingPoseRegion(borne, planted.region);
  const { height } = planted;
  return ({ fit, mine }: IHumanCarriedCouplingFitRead): number[] => {
    const above: number = fit.place(region(mine)).y - height;
    return [above, -above];
  };
}
