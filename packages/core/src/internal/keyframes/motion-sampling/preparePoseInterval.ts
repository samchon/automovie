import { AutoMovieGeometrySkeletonBonesOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IPoseJointIndex } from "./IPoseJointIndex";
import { prepareLerpTransform } from "./prepareLerpTransform";

const BONE_COUNT = AutoMovieGeometrySkeletonBonesOperations.BONE_COUNT;
const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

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
  const seen: Uint8Array = new Uint8Array(BONE_COUNT);
  const bones: AutoMovieHumanoidBone[] = [];
  const rawFlags: number[] = [];
  const rawParams: number[] = [];
  const lists: readonly (readonly IAutoMovieJointPose[])[] = [
    from.joints,
    to.joints,
  ];
  for (let l: number = 0; l < 2; ++l) {
    const joints: readonly IAutoMovieJointPose[] = lists[l]!;
    for (let j: number = 0; j < joints.length; ++j) {
      const bone: AutoMovieHumanoidBone = joints[j]!.bone;
      const index: number = BONE_INDEX[bone];
      if (seen[index] === 1) continue;
      seen[index] = 1;
      const lo: IAutoMovieJointPose | undefined = from.byBone[index];
      const hi: IAutoMovieJointPose | undefined = to.byBone[index];
      const lf: number | null = lo?.flexion ?? null;
      const hf: number | null = hi?.flexion ?? null;
      const la: number | null = lo?.abduction ?? null;
      const ha: number | null = hi?.abduction ?? null;
      const lt: number | null = lo?.twist ?? null;
      const ht: number | null = hi?.twist ?? null;
      const flag: number =
        (lf !== null || hf !== null ? 1 : 0) |
        (la !== null || ha !== null ? 2 : 0) |
        (lt !== null || ht !== null ? 4 : 0);
      const f0: number = lf ?? 0;
      const a0: number = la ?? 0;
      const t0: number = lt ?? 0;
      bones.push(bone);
      rawFlags.push(flag);
      rawParams.push(
        f0,
        (hf ?? 0) - f0,
        a0,
        (ha ?? 0) - a0,
        t0,
        (ht ?? 0) - t0,
      );
    }
  }
  const count: number = bones.length;
  const flags: Uint8Array = Uint8Array.from(rawFlags);
  const params: Float64Array = Float64Array.from(rawParams);
  const root: (u: number) => IAutoMovieTransform | null = prepareLerpTransform(
    from.pose.root,
    to.pose.root,
  );
  const start: number | undefined = from.pose.compression;
  const end: number | undefined = to.pose.compression;
  const hasCompression: boolean = start !== undefined || end !== undefined;
  const c0: number = start ?? 0;
  const dc: number = (end ?? 0) - c0;

  return (u: number): IAutoMoviePose => {
    const joints: IAutoMovieJointPose[] = new Array<IAutoMovieJointPose>(count);
    for (let i: number = 0; i < count; ++i) {
      const flag: number = flags[i]!;
      const base: number = 6 * i;
      joints[i] = {
        bone: bones[i]!,
        flexion:
          (flag & 1) !== 0 ? params[base]! + params[base + 1]! * u : null,
        abduction:
          (flag & 2) !== 0 ? params[base + 2]! + params[base + 3]! * u : null,
        twist:
          (flag & 4) !== 0 ? params[base + 4]! + params[base + 5]! * u : null,
      };
    }
    const sample: IAutoMoviePose = {
      skeleton,
      root: root(u),
      joints,
    };
    if (hasCompression) sample.compression = c0 + dc * u;
    return sample;
  };
}
