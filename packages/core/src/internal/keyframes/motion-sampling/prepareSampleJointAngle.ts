import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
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
  const atKey: number[] = [];
  const interior: (number | null)[] = [];
  for (const key of motion.keyframes) {
    // The original pose exposes the first duplicate at keys and the last
    // duplicate when interpolating a segment.
    let first: IAutoMovieJointPose | undefined;
    let last: IAutoMovieJointPose | undefined;
    for (const joint of key.pose.joints) {
      if (joint.bone !== bone) continue;
      if (first === undefined) first = joint;
      last = joint;
    }
    const value: number | null = last?.[axis] ?? null;
    atKey.push((first === last ? value : first?.[axis]) ?? 0);
    interior.push(value);
  }
  return prepareReadMotion(
    motion,
    (_key: IAutoMovieKeyframe, index: number): number => atKey[index]!,
    (_lo: IAutoMovieKeyframe, _hi: IAutoMovieKeyframe, index: number) => {
      const angle: (u: number) => number | null = prepareLerpAxis(
        interior[index],
        interior[index + 1],
      );
      return (u: number): number => angle(u) ?? 0;
    },
  );
}
