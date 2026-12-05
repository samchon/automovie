import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMoviePose,
  IAutoMovieTransform,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import { prepareLerpAxis } from "./prepareLerpAxis";
import { prepareLerpTransform } from "./prepareLerpTransform";

/** Bind a motion's adjacent pose intervals in ascending key order. */
export function prepareInterpolatePose(
  skeleton: string,
): (
  lo: IAutoMovieKeyframe,
  hi: IAutoMovieKeyframe,
  index: number,
) => (u: number) => IAutoMoviePose {
  let previous: IPoseJointIndex | undefined;
  return (
    lo: IAutoMovieKeyframe,
    hi: IAutoMovieKeyframe,
    index: number,
  ): ((u: number) => IAutoMoviePose) => {
    const from: IPoseJointIndex =
      index === 0 ? prepareJointIndex(lo.pose) : previous!;
    const to: IPoseJointIndex = prepareJointIndex(hi.pose);
    previous = to;
    return preparePoseInterval(skeleton, from, to);
  };
}

function prepareJointIndex(pose: IAutoMoviePose): IPoseJointIndex {
  const joints: readonly IAutoMovieJointPose[] = pose.joints;
  // Each pose's last record of a bone, by the bone's index.
  const byBone: (IAutoMovieJointPose | undefined)[] = [];
  for (const joint of joints)
    byBone[AutoMovieEngineBoneIndex[joint.bone]] = joint;
  return { pose, joints, byBone };
}

function preparePoseInterval(
  skeleton: string,
  from: IPoseJointIndex,
  to: IPoseJointIndex,
): (u: number) => IAutoMoviePose {
  const placed: (ILerpJoint | undefined)[] = [];
  const order: ILerpJoint[] = [];
  for (const joints of [from.joints, to.joints])
    for (const { bone } of joints) {
      const index: number = AutoMovieEngineBoneIndex[bone];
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
  return (u: number): IAutoMoviePose => ({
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
}

interface IPoseJointIndex {
  pose: IAutoMoviePose;
  joints: readonly IAutoMovieJointPose[];
  byBone: readonly (IAutoMovieJointPose | undefined)[];
}

/** One joint between two keys: each axis by the segment's parameter. */
interface ILerpJoint {
  bone: AutoMovieHumanoidBone;
  flexion: (u: number) => number | null;
  abduction: (u: number) => number | null;
  twist: (u: number) => number | null;
}
