import {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotion,
} from "@automovie/interface";

import { prepareLerpAxis } from "./prepareLerpAxis";
import { prepareReadMotion } from "./prepareReadMotion";

/** Prepare the same angle a sampled pose exposes for one joint axis. */
export function prepareSampleJointAngle(
  motion: IAutoMovieMotion,
  bone: AutoMovieHumanoidBone,
  axis: "flexion" | "abduction" | "twist",
): (t: number) => number {
  const angles = motion.keyframes.map((key) => {
    // The original pose exposes the first duplicate at endpoints and the last
    // duplicate when interpolating a segment.
    let first: IAutoMovieJointPose | undefined;
    let last: IAutoMovieJointPose | undefined;
    for (const joint of key.pose.joints) {
      if (joint.bone !== bone) continue;
      if (first === undefined) first = joint;
      last = joint;
    }
    return {
      endpoint: first?.[axis] ?? 0,
      interior: last?.[axis] ?? null,
    };
  });
  return prepareReadMotion(
    motion,
    (_key, index) => angles[index]!.endpoint,
    (_lo, _hi, index) => {
      const angle = prepareLerpAxis(
        angles[index]!.interior,
        angles[index + 1]!.interior,
      );
      return (u): number => angle(u) ?? 0;
    },
  );
}
