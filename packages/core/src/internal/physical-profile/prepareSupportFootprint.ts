import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalProfile,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieCorePhysicalBalanceTypes,
} from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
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
  poses: AutoMovieCorePhysicalBalanceTypes.PoseSource,
) => IAutoMovieVector3[] {
  const footprint: ReturnType<typeof preparePhysicalSupportFootprint> =
    preparePhysicalSupportFootprint(profile, limb, floor);
  const lookup = preparePhysicalSupportPoseLookup(profile);
  return (
    poses: AutoMovieCorePhysicalBalanceTypes.PoseSource,
  ): IAutoMovieVector3[] =>
    footprint(lookup(poses));
}
