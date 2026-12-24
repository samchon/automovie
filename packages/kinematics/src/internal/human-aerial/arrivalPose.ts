import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieMotionHumanFlight as Flight,
  IAutoMovieJointPose,
} from "@automovie/interface";

import { supportPosture } from "../human-support/supportPosture";
import type { IRig } from "../performance/retainedRigs";

/** The entered joints with those of an arrival shape in their place. */
export function arrivalPose(
  { joints }: Flight.AirborneShape,
  entered: readonly IAutoMovieJointPose[],
  { parents }: IRig,
): readonly IAutoMovieJointPose[] | undefined {
  const pose = new Map(entered.map((joint) => [joint.bone, joint]));
  const posture = supportPosture(
    { time: "arrival", posture: { joints } },
    pose,
    parents,
  );
  if (!posture) return undefined;
  for (const bone of Object.keys(posture.joints) as Bone[]) {
    const [flexion, abduction, twist] = posture.joints[bone]!;
    pose.set(bone, { bone, flexion, abduction, twist });
  }
  return [...pose.values()];
}
