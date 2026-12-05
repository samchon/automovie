import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbReference,
  IAutoMovieJointPose,
  IAutoMoviePlantChain,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanLimbChain } from "../../limb-chain-placement/humanLimbChain";

/**
 * A limb's reference solution read off a pose: the clinical angles of its
 * upper and lower bones.
 *
 *   A law solves the limb once at the instant its action is about (the
 *   grasp, the clasp, the placement) and hands the result to every goal of
 *   the stroke as `HumanPosture.IGoal.reference`.
 *
 * @param limb The limb.
 * @returns The reader of the reference from the pose the limb was solved in.
 */
export function prepareHumanLimbReference(
  limb: AutoMovieHumanLimb,
): (pose: IAutoMoviePose) => IAutoMovieHumanLimbReference {
  const bones: IAutoMoviePlantChain = humanLimbChain(limb);
  const upper = prepareRead(bones.upper);
  const lower = prepareRead(bones.lower);
  return (pose: IAutoMoviePose): IAutoMovieHumanLimbReference => ({
    upper: upper(pose),
    lower: lower(pose),
  });
}

/**
 * A bone's clinical angles in a pose, clinical zero where it has no record.
 */
function prepareRead(
  bone: AutoMovieHumanoidBone,
): (pose: IAutoMoviePose) => readonly [number, number, number] {
  return (pose: IAutoMoviePose): readonly [number, number, number] => {
    const joint: IAutoMovieJointPose | undefined = pose.joints.find(
      (j: IAutoMovieJointPose): boolean => j.bone === bone,
    );
    return [joint?.flexion ?? 0, joint?.abduction ?? 0, joint?.twist ?? 0];
  };
}
