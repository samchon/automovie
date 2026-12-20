import { AutoMovieGeometryJointRomOperations as Rom } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieSkeleton as Skeleton,
} from "@automovie/interface";

export function prepareRange(skeleton?: Skeleton) {
  const limits = new Map(skeleton?.bones.map((bone) => [bone.bone, bone.constraint]));
  const scans = new Map<Bone, ReturnType<typeof Rom.prepareScanJointRom> | null>();
  return (row: Reader.ISubject) => {
    if (!row.motion) return null;
    let worst = 0;
    let where = "";
    for (const joint of row.motion.pose.joints) {
      const bone = joint.bone;
      if (skeleton && !limits.has(bone)) return null;
      if (!scans.has(bone)) {
        const limit = Rom.readJointRomConstraint(bone, limits.get(bone) ?? null);
        scans.set(bone, limit ? Rom.prepareScanJointRom(bone, limit) : null);
      }
      scans.get(bone)?.(joint, (axis, _angle, excess) => {
        if (excess > worst) {
          worst = excess;
          where = bone + "." + axis;
        }
      });
    }
    return { value: worst, where };
  };
}
