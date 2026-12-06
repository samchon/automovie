import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalProfile,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieEnginePhysicalBalanceTypes,
} from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import {
  preparePhysicalSupportFootprint,
} from "../physical-balance/preparePhysicalSupportFootprint";
import {
  preparePhysicalSupportPoseLookup,
} from "../physical-balance/preparePhysicalSupportPoseLookup";

export function prepareSupportFootprint(
  profile: IAutoMoviePhysicalProfile,
  limb: IAutoMovieFootfallPattern["limbs"][number],
  floor: number,
): (
  poses: AutoMovieEnginePhysicalBalanceTypes.PoseSource,
) => IAutoMovieVector3[] {
  const footprint: ReturnType<typeof preparePhysicalSupportFootprint> =
    preparePhysicalSupportFootprint(profile, limb, floor);
  const lookup = preparePhysicalSupportPoseLookup(profile);
  return (
    poses: AutoMovieEnginePhysicalBalanceTypes.PoseSource,
  ): IAutoMovieVector3[] =>
    footprint(lookup(poses));
}
