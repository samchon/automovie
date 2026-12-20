import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type { IAutoMovieJointPose, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IArmTrack } from "../human-custody/IArmTrack";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IRig } from "../performance/retainedRigs";
import type { prepareLimbFit } from "./prepareLimbFit";

/** Fit the grip once. Before contact the free arm travels in clinical coordinates. */
export function preparePickup(
  track: IArmTrack,
  rig: IRig,
  grip: Frame,
  bind: typeof prepareLimbFit,
): IGoalTrack["pickup"] {
  const { pickup, side, start, end, action } = track;
  const { skeleton, resolve } = rig;
  if (!pickup || !rig.human || !skeleton || !resolve) return;
  const { opening, closure } = pickup;
  const arm = [`${side}UpperArm`, `${side}LowerArm`, `${side}Hand`] as const;
  const elbow = Index[arm[1]], hand = Index[arm[2]];
  const middle = closure.bones?.[elbow];
  const target = track.at({ filmSecond: end }, closure);
  const fit = bind(rig, `${side}Arm`);
  if (!middle || !closure.bones || !target || !fit) return;
  const wrist = Rigid.prepareParent(grip)(target);
  const result = fit(closure.root, closure.motion?.pose ?? { skeleton: skeleton.id, root: null, joints: [] },
    closure.bones, { point: wrist.position, rotation: wrist.rotation, reach: "exact",
      bend: Rigid.preparePoint(closure.root)(middle.worldPosition), contact: grip.position }, action);
  // An unavailable closure cannot authorize a joint path. Preserve the
  // original world-space request and its diagnostic at the sampled time.
  if (!result.success) return;
  const curves = arm.map((bone) => {
    const a = opening.motion?.pose.joints.find((joint) => joint.bone === bone);
    const b = result.value.pose.joints.find((joint) => joint.bone === bone);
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
      bend: world(bones[elbow]!.worldPosition), reach: "exact", contact: grip.position } };
  };
}
