import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";
import { prepareResolveHumanTrunk } from "./prepareResolveHumanTrunk";

/*
 * The borne body of a coupled carry placed on its bearer: the carry's key
 * posture, the region places both bodies are read at, the anchor bone the borne
 * body rides, its posture carried by that bone at each instant and the bearer's
 * hold places. `HumanCarriedCoupling` states the coupling these read.
 */

/*
 * The bones `resolveHumanTrunk` places from a posture's root and joints
 * alone.
 */
const HUMAN_CARRIED_COUPLING_POSE_TRUNK: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
  "leftShoulder",
  "rightShoulder",
];

/*
 * A posture's bones as far as the anchor needs them: the trunk's alone
 * (`resolveHumanTrunk`) for a trunk anchor, the whole fitted pose for a
 * limb's.
 * Parameter body: The body.
 * Parameter anchor: The anchor bone.
 * Parameter requested: The bones the caller reads; every bone when absent.
 * Returns: The reader of a posture's resolved bones, only the requested ones
 * and their ancestors when a set is given.
 */
export function prepareHumanCarriedCouplingPoseBones(
  body: IAutoMovieMotionHumanBody,
  anchor: AutoMovieHumanoidBone,
  requested?: readonly AutoMovieHumanoidBone[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieResolvedBones {
  if (HUMAN_CARRIED_COUPLING_POSE_TRUNK.includes(anchor))
    return prepareResolveHumanTrunk(body, requested);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieResolvedBones =>
    read(resolve(posture).pose);
}
