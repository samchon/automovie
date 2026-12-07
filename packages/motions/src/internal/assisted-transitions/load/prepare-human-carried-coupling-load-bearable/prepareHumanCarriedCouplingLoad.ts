import type {
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLoad,
} from "@automovie/interface";

import type {
  HumanCarriedCouplingLoadBones,
} from "../HumanCarriedCouplingLoadBones";
import type {
  IHumanCarriedCouplingLoadStanding,
} from "../IHumanCarriedCouplingLoadStanding";
import {
  prepareHumanCarriedCouplingLoadStanding,
} from "../prepareHumanCarriedCouplingLoadStanding";

/**
 * The bearer's load for its lean (`HumanCarriedLean.layer`,
 * `HumanLoad.lean`): its own mass and centre height, and the borne mass with
 * its distance ahead of the bearer's centre along the facing.
 * Parameter bearer: The bearer's body.
 * Parameter coupling: The coupling.
 * Parameter role: The bearer's role.
 * Returns: The reader of the load, the share of the borne mass this bearer's
 * contacts carry, from the actual key bones resolved for this bearer and
 * coupling.
 */
export function prepareHumanCarriedCouplingLoad(
  bearer: IAutoMovieMotionHumanBody,
  coupling: IAutoMovieMotionCoupling,
  role: string,
): (
  bones: HumanCarriedCouplingLoadBones,
) => IAutoMovieMotionHumanLoad.ILeanProps {
  const { at }: ReturnType<typeof prepareHumanCarriedCouplingLoadStanding> =
    prepareHumanCarriedCouplingLoadStanding(bearer, coupling, role);
  return (
    bones: HumanCarriedCouplingLoadBones,
  ): IAutoMovieMotionHumanLoad.ILeanProps => {
    const standing: IHumanCarriedCouplingLoadStanding = at(bones);
    return {
      mass: standing.mass,
      height: standing.own.y,
      load: standing.load,
      ahead: standing.borne.z - standing.own.z,
    };
  };
}
