import type { AutoMovieHumanoidBone as Bone, IAutoMovieJointPose } from "@automovie/interface";

import type { prepareAdditions } from "../human-layers/prepareAdditions";

/** Add clinical degrees to the joints of a pose, from rest where the pose does not name one. */
export function addTurns(
  joints: readonly IAutoMovieJointPose[],
  turns: prepareAdditions.ISum["joints"],
): IAutoMovieJointPose[] {
  const added = new Map<Bone, IAutoMovieJointPose>(joints.map((joint) => [joint.bone, joint]));
  for (const [bone, turn] of turns) {
    const joint: IAutoMovieJointPose | undefined = added.get(bone);
    added.set(bone, { bone, flexion: (joint?.flexion ?? 0) + turn.flexion,
      abduction: (joint?.abduction ?? 0) + turn.abduction, twist: (joint?.twist ?? 0) + turn.twist });
  }
  return [...added.values()];
}
