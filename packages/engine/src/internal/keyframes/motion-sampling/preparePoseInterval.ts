import type {
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieTransform,
} from "@automovie/interface";

import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import { prepareLerp } from "../envelopes/prepareLerp";
import type { ILerpJoint } from "./ILerpJoint";
import type { IPoseJointIndex } from "./IPoseJointIndex";
import { prepareLerpAxis } from "./prepareLerpAxis";
import { prepareLerpTransform } from "./prepareLerpTransform";

/**
 * Prepare the pose between two indexed poses by the segment's eased share:
 * bones in the order they first appear in `from` then `to`, each axis blended
 * with an unauthored side as zero, and the root blended as a transform.
 * Compression also starts or ends at zero when only one key sets it.
 */
export function preparePoseInterval(
  skeleton: string,
  from: IPoseJointIndex,
  to: IPoseJointIndex,
): (u: number) => IAutoMoviePose {
  const placed: (ILerpJoint | undefined)[] = [];
  const order: ILerpJoint[] = [];
  for (const joints of [from.joints, to.joints])
    for (const { bone } of joints) {
      const index: number = BONE_INDEX[bone];
      if (placed[index] !== undefined) continue;
      const lo: IAutoMovieJointPose | undefined = from.byBone[index];
      const hi: IAutoMovieJointPose | undefined = to.byBone[index];
      const joint: ILerpJoint = {
        bone,
        flexion: prepareLerpAxis(lo?.flexion ?? null, hi?.flexion ?? null),
        abduction: prepareLerpAxis(lo?.abduction ?? null, hi?.abduction ?? null),
        twist: prepareLerpAxis(lo?.twist ?? null, hi?.twist ?? null),
      };
      placed[index] = joint;
      order.push(joint);
    }
  const root: (u: number) => IAutoMovieTransform | null = prepareLerpTransform(
    from.pose.root,
    to.pose.root,
  );
  const pose: (u: number) => IAutoMoviePose = (u: number): IAutoMoviePose => ({
    skeleton,
    root: root(u),
    joints: order.map(
      (joint: ILerpJoint): IAutoMovieJointPose => ({
        bone: joint.bone,
        flexion: joint.flexion(u),
        abduction: joint.abduction(u),
        twist: joint.twist(u),
      }),
    ),
  });
  const start: number | undefined = from.pose.compression;
  const end: number | undefined = to.pose.compression;
  if (start === undefined && end === undefined) return pose;
  const compression: (u: number) => number = prepareLerp(
    start ?? 0,
    end ?? 0,
  );
  return (u: number): IAutoMoviePose => {
    const sample: IAutoMoviePose = pose(u);
    sample.compression = compression(u);
    return sample;
  };
}
