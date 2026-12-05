import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanWalkLegClearance,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkLegCapsulesPrepared } from "./IWalkLegCapsulesPrepared";
import type { IWalkLegCapsulesRequested } from "./IWalkLegCapsulesRequested";
import { prepareWalkLegCapsulesToes } from "./prepareWalkLegCapsulesToes";

/**
 * The leg's requested posed bones, world frame.
 * Parameter prepared: The body's leg-collider preparation, for the foot-to-toes
 * rest offset.
 * Returns: Fresh resolved-bone records in thigh/shank/foot/toes order, of the
 * segments requested, by the posed hip, knee, ankle and segment rotations: a
 * reading requests only the segments that may meet the other leg.
 */
export function prepareWalkLegCapsulesBones(
  prepared: IWalkLegCapsulesPrepared,
): (
  leg: IAutoMovieMotionHumanWalkLegClearance.ILeg,
  requested: IWalkLegCapsulesRequested,
) => IAutoMovieResolvedBones {
  const toesOf: ReturnType<typeof prepareWalkLegCapsulesToes> =
    prepareWalkLegCapsulesToes(prepared);
  return (leg, requested) => {
    const [thigh, shank, foot, toes] = (
      leg.side === "left" ? prepared.left : prepared.right
    ).segments;
    const out: (IAutoMovieResolvedBone | undefined)[] = [];
    if (requested.thigh)
      out[thigh!.index] = resolved(thigh!.bone, leg.hip, leg.thigh);
    if (requested.shank)
      out[shank!.index] = resolved(shank!.bone, leg.knee, leg.shank);
    if (requested.foot)
      out[foot!.index] = resolved(foot!.bone, leg.ankle, leg.rotation);
    if (requested.toes)
      out[toes!.index] = resolved(toes!.bone, toesOf(leg), leg.rotation);
    return out;
  };
}

/**
 * A posed bone's record.
 */
function resolved(
  bone: AutoMovieHumanoidBone,
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieResolvedBone {
  return {
    bone,
    localRotation: rotation,
    worldPosition: position,
    worldRotation: rotation,
  };
}
