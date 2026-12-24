import {
  AutoMovieGeometryHumanoidRomOperations as HumanoidRom,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometrySwingTwistRange as SwingTwist,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieSkeleton as Skeleton,
} from "@automovie/interface";

export function prepareRange(skeleton?: Skeleton) {
  const limits = new Map(
    skeleton?.bones.map((bone) => [bone.bone, bone.constraint]),
  );
  const scans = new Map<Bone, ReturnType<typeof Rom.prepareScanJointRom> | null>();
  const shared = skeleton &&
    Rom.prepareJointSumLimits(HumanoidRom.stateHumanoid(skeleton), HumanoidRom.HUMANOID_REST_FRAMES);
  let worst = 0;
  let where = "";
  let currentBone: Bone = "hips";
  const record = (axis: string, _angle: number, excess: number): void => {
    if (excess > worst) {
      worst = excess;
      where = currentBone + "." + axis;
    }
  };
  return (row: Reader.ISubject) => {
    if (!row.motion) return null;
    worst = 0;
    where = "";
    const joints = row.motion.pose.joints;
    for (let i = 0; i < joints.length; ++i) {
      const joint = joints[i]!;
      const bone = joint.bone;
      if (skeleton && !limits.has(bone)) return null;
      let scan = scans.get(bone);
      if (scan === undefined) {
        const limit = Rom.readJointRomConstraint(
          bone,
          limits.get(bone) ?? null,
        );
        // Read by the axes that turn the bone, or the audit and the clamp bound it differently.
        const frame = limit?.swingTwist && skeleton
          ? SwingTwist.of(bone, skeleton)
          : undefined;
        scan =
          limit ? Rom.prepareScanJointRom(limit, frame && SwingTwist.prepare(frame, limit)) : null;
        scans.set(bone, scan);
      }
      if (scan) {
        currentBone = bone;
        scan(joint, record);
      }
    }
    shared?.scan(joints, ({ limit, excess }) => {
      if (excess > worst) {
        worst = excess;
        where = "sumLimits." + limit;
      }
    });
    return { value: worst, where };
  };
}
