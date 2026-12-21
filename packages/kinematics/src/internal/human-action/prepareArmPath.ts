import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type { AutoMovieHumanSide, AutoMovieHumanoidBone, IAutoMovieJointPose, IAutoMoviePose, IAutoMovieVector3 } from "@automovie/interface";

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
  unwind = false,
  collar = false,
  thumb = false,
  digits?: ReadonlySet<AutoMovieHumanoidBone>,
  bow?: { readonly abduction?: number; readonly flexion?: number },
  midpoint?: IAutoMoviePose,
) {
  const arm = [`${side}UpperArm`, `${side}LowerArm`, `${side}Hand`] as const;
  const elbow = Index[arm[1]], hand = Index[arm[2]];
  const { share, rate } = Sampling.prepareMinimumJerk();
  const rates = new Map<AutoMovieHumanoidBone, number>();
  const peak = rate(0.5) * Q.DEG2RAD / (end - start);
  const bowRateScale = Math.PI / rate(0.5);
  const shoulder = `${side}Shoulder` as const;
  const baseThumb = `${side}ThumbMetacarpal` as const;
  const moving: AutoMovieHumanoidBone[] = [...arm];
  if (collar) moving.push(shoulder);
  if (thumb) moving.push(baseThumb);
  if (digits) moving.push(...digits);
  const curves = moving.map((bone) => {
    const a = opening?.joints.find((joint) => joint.bone === bone);
    const b = closure?.joints.find((joint) => joint.bone === bone);
    const m = midpoint?.joints.find((joint) => joint.bone === bone);
    let travel = 0;
    function axis(name: "flexion" | "abduction" | "twist") {
      const neutral = AutoMovieHumanoidRestFrame[bone]?.[name]?.neutral ?? 0;
      const from = a?.[name] ?? neutral;
      const delta = (b?.[name] ?? neutral) - from;
      // Let the elbow swing out while the tool turns. The two inner
      // cubic Bezier controls are neutral, so twist stays inside the
      // clinical range. Derivative controls bound every seek.
      if (unwind && bone === arm[0] && name === "twist" && delta !== 0) {
        const left = from - neutral;
        const right = left + delta;
        travel += 3 * Math.max(Math.abs(left), Math.abs(right));
        const slope = 3 * left;
        return (u: number) => u === 1 ? from + delta : from + u * (-slope + u * (slope + u * delta));
      }
      const detour = bone === arm[0] && (name === "abduction" || name === "flexion") ? (bow?.[name] ?? 0) : 0;
      if (detour !== 0) {
        travel += Math.abs(delta) + bowRateScale * Math.abs(detour);
        return (u: number, tau: number) => {
          const s = Math.sin(Math.PI * tau);
          return from + u * delta + detour * s * s;
        };
      }
      const midValue = m?.[name];
      const midOffset = typeof midValue === "number" ? midValue - (from + 0.5 * delta) : 0;
      if (midOffset !== 0) {
        travel += Math.abs(delta) + 4 * Math.abs(midOffset);
        return (u: number, _tau: number) => from + u * delta + 4 * u * (1 - u) * midOffset;
      }
      travel += Math.abs(delta);
      return (u: number, _tau: number) => from + u * delta;
    }
    const flexion = axis("flexion"), abduction = axis("abduction"), twist = axis("twist");
    rates.set(bone, travel * peak);
    return (u: number, tau: number): IAutoMovieJointPose => ({
      bone,
      flexion: flexion(u, tau),
      abduction: abduction(u, tau),
      twist: twist(u, tau),
    });
  });
  const read: NonNullable<IGoalTrack["pickup"]> = (second, base, root) => {
    const tau = Math.max(0, Math.min(1, (second - start) / (end - start)));
    const u = share(tau);
    const joints = base.joints.filter(({ bone }) => bone !== arm[0] && bone !== arm[1] && bone !== arm[2] &&
      (!collar || bone !== shoulder) && (!thumb || bone !== baseThumb) && !digits?.has(bone));
    for (const curve of curves) joints.push(curve(u, tau));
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
  return Object.assign(read, { rates, start, end });
}
