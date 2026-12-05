import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/*
 * A run of a body's bones as the engine's chain solver reads it
 * (`AutoMovieEngineMotionChain`): each link's rest placement, clinical axes and
 * range of motion, read once from the rig, and each posture's articulations and
 * the root link's parent frame, read per posture.
 *
 * A link's articulation is the joint's clinical angles through the rig's merged
 * axes and the humanoid rest frame (`jointToQuaternion`), the rotation the
 * forward kinematics composes after the bone's rest rotation, so a solved
 * rotation is written back as the same clinical angles
 * (`decomposeJointRotation`, read on the joint's range). Each link's limit is
 * the joint's range made rest-relative by the same frame, so the solver holds
 * exactly the range the posture resolver clamps by.
 *
 * A posture whose limb goals move a link (an arm chain under a reach goal) is
 * read through the limb fit, and the written posture holds that limb by its
 * fitted angles instead of the goal, since the chain now sets its joints. Any
 * other posture is read by forward kinematics of its set joints alone.
 */

/**
 * The bones from `root` down to `tip`, root first, each the parent of the
 * next, or null when `tip` does not descend from `root`.
 */
export function humanChainBetween(
  body: IAutoMovieMotionHumanBody,
  root: AutoMovieHumanoidBone,
  tip: AutoMovieHumanoidBone,
): AutoMovieHumanoidBone[] | null {
  const out: AutoMovieHumanoidBone[] = [];
  let bone: AutoMovieHumanoidBone | null = tip;
  while (bone !== null) {
    out.unshift(bone);
    if (bone === root) return out;
    bone = body.bones[AutoMovieEngineBoneIndex[bone]]?.parent ?? null;
  }
  return null;
}
