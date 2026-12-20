import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type { AutoMovieHumanSide, IAutoMovieJointPose, IAutoMoviePose, IAutoMovieVector3 } from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IRig } from "../performance/retainedRigs";

/** Travel in clinical coordinates where no wrist path is prescribed. */
export function prepareArmPath(
  side: AutoMovieHumanSide,
  resolve: NonNullable<IRig["resolve"]>,
  start: number,
  end: number,
  opening: IAutoMoviePose | undefined,
  closure: IAutoMoviePose | undefined,
  contact?: IAutoMovieVector3,
): NonNullable<IGoalTrack["pickup"]> {
  const arm = [`${side}UpperArm`, `${side}LowerArm`, `${side}Hand`] as const;
  const elbow = Index[arm[1]], hand = Index[arm[2]];
  const curves = arm.map((bone) => {
    const a = opening?.joints.find((joint) => joint.bone === bone);
    const b = closure?.joints.find((joint) => joint.bone === bone);
    function axis(name: "flexion" | "abduction" | "twist") {
      const neutral = AutoMovieHumanoidRestFrame[bone]?.[name]?.neutral ?? 0;
      const from = a?.[name] ?? neutral;
      const delta = (b?.[name] ?? neutral) - from;
      return (u: number) => from + u * delta;
    }
    const flexion = axis("flexion"), abduction = axis("abduction"), twist = axis("twist");
    return (u: number): IAutoMovieJointPose => ({ bone, flexion: flexion(u), abduction: abduction(u), twist: twist(u) });
  });
  const { share } = Sampling.prepareMinimumJerk();
  return (second, base, root) => {
    const u = share((second - start) / (end - start));
    const joints = base.joints.filter(({ bone }) => bone !== arm[0] && bone !== arm[1] && bone !== arm[2]);
    for (const curve of curves) joints.push(curve(u));
    const pose = { ...base, joints };
    const bones = resolve(pose);
    const tip = bones[hand]!;
    // Use the exact world product checked by prepareLimbFit. Normalizing
    // one side again would trigger IK on the pose just resolved.
    const world = Rigid.preparePoint(root);
    return { pose, bones, goal: { point: world(tip.worldPosition),
      rotation: Q.multiply(root.rotation, tip.worldRotation),
      bend: world(bones[elbow]!.worldPosition), reach: "exact", contact } };
  };
}
