import {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieTransform,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import { prepareLerpAxis } from "./prepareLerpAxis";
import { prepareLerpTransform } from "./prepareLerpTransform";

export function prepareInterpolatePose(
  skeleton: string,
  a: IAutoMoviePose,
  b: IAutoMoviePose,
): (u: number) => IAutoMoviePose {
  // Each pose's last record of a bone, by the bone's index.
  const from: (IAutoMovieJointPose | undefined)[] = [];
  for (const joint of a.joints)
    from[AutoMovieEngineBoneIndex[joint.bone]] = joint;
  const to: (IAutoMovieJointPose | undefined)[] = [];
  for (const joint of b.joints)
    to[AutoMovieEngineBoneIndex[joint.bone]] = joint;
  const placed: (ILerpJoint | undefined)[] = [];
  const order: ILerpJoint[] = [];
  for (const { bone } of [...a.joints, ...b.joints]) {
    const index: number = AutoMovieEngineBoneIndex[bone];
    if (placed[index] !== undefined) continue;
    const lo: IAutoMovieJointPose | undefined = from[index];
    const hi: IAutoMovieJointPose | undefined = to[index];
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
    a.root,
    b.root,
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

/* One joint between two keys: each axis by the segment's parameter. */
interface ILerpJoint {
  bone: AutoMovieHumanoidBone;
  flexion: (u: number) => number | null;
  abduction: (u: number) => number | null;
  twist: (u: number) => number | null;
}
