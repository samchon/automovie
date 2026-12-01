import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { resolveHumanTrunk } from "./resolveHumanTrunk";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";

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
 * Parameter posture: The posture.
 * Parameter anchor: The anchor bone.
 * Parameter requested: The bones the caller reads; every bone when absent.
 * Returns: The resolved bones, only the requested ones and their ancestors
 * when a set is given.
 */
export function humanCarriedCouplingPoseBones(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  anchor: AutoMovieHumanoidBone,
  requested?: ReadonlySet<AutoMovieHumanoidBone>,
): Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
  if (HUMAN_CARRIED_COUPLING_POSE_TRUNK.includes(anchor))
    return resolveHumanTrunk(
      body,
      posture,
      undefined,
      requested,
    );
  return poseBones(
    body,
    resolveHumanPosture(body, posture, undefined, {}).pose,
    requested,
  );
}
