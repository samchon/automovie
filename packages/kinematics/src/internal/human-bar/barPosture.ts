import { AutoMovieGeometryJointRomOperations as Rom } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanBase as Base,
  AutoMovieHumanoidBone as Bone,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieJointPose as Joint,
} from "@automovie/interface";

import { supportPosture } from "../human-support/supportPosture";
import type { IRig } from "../performance/retainedRigs";

export function barPosture(
  rig: IRig,
  joints: readonly Joint[],
  enteredBones?: IAutoMovieResolvedBones,
) {
  const entry = new Map(joints.map((j) => [j.bone, j]));
  const constraints = new Map(
    rig.skeleton!.bones.map((b) => [b.bone, b.constraint]),
  );
  const scans = new Map<Bone, ReturnType<typeof Rom.prepareScanJointRom> | null>();
  return function read(key: Base.ISupportKey<string>) {
    const posture = supportPosture(key, entry, rig.parents);
    if (!posture || posture.pitch || posture.yaw || posture.roll)
      return undefined;
    const selected = new Map(entry);
    const changed = Object.keys(posture.joints) as Bone[];
    for (const bone of changed) {
      const [flexion, abduction, twist] = posture.joints[bone]!;
      const joint: Joint = { bone, flexion, abduction, twist };
      if (!scans.has(bone)) {
        const limit = Rom.readJointRomConstraint(
          bone,
          constraints.get(bone) ?? null,
        );
        scans.set(bone, limit && Rom.prepareScanJointRom(bone, limit));
      }
      let excess: number = 0;
      scans.get(bone)?.(joint, (_axis, _angle, amount) => {
        excess = Math.max(excess, amount);
      });
      if (!(excess <= Rom.ROM_TOLERANCE)) return undefined;
      selected.set(bone, joint);
    }
    const pose: IAutoMoviePose = {
      skeleton: rig.skeleton!.id,
      root: null,
      joints: [...selected.values()],
    };
    return {
      posture,
      pose,
      bones: !changed.length && enteredBones ? enteredBones : rig.resolve!(pose),
    };
  };
}
