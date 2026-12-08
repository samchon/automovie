import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalProfile,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import { prepareConvexHull2D } from "../convex-hull/hullQueries";
import { preparePhysicalSupportFootprint } from "../physical-balance/preparePhysicalSupportFootprint";
import { preparePhysicalSupportPoseLookup } from "../physical-balance/preparePhysicalSupportPoseLookup";
import { PHYSICAL_STANCE_BALANCE_MARGIN } from "./PHYSICAL_STANCE_BALANCE_MARGIN";
import { preparePhysicalStanceSupportShrink } from "./preparePhysicalStanceSupportShrink";

export function preparePhysicalStanceSupportPolygon(
  profile: IAutoMoviePhysicalProfile,
  limbs: readonly IAutoMovieFootfallPattern.ILimb[],
  floor: number,
): (
  poses: AutoMovieEnginePhysicalBalanceTypes.PoseSource,
) => IAutoMovieVector3[] {
  const shrink: (
    polygon: readonly IAutoMovieVector3[],
  ) => IAutoMovieVector3[] = preparePhysicalStanceSupportShrink(
    PHYSICAL_STANCE_BALANCE_MARGIN,
  );
  const hullOf: (
    points: readonly IAutoMovieVector3[],
  ) => IAutoMovieVector3[] = prepareConvexHull2D();
  const footprints = limbs.map((limb) =>
    preparePhysicalSupportFootprint(profile, limb, floor),
  );
  const lookup = preparePhysicalSupportPoseLookup(profile);
  return (
    poses: AutoMovieEnginePhysicalBalanceTypes.PoseSource,
  ): IAutoMovieVector3[] => {
    const pose: AutoMovieEnginePhysicalBalanceTypes.PoseLookup =
      lookup(poses);
    return shrink(hullOf(footprints.flatMap((read) => read(pose))));
  };
}
