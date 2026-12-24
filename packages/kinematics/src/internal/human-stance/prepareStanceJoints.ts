import {
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryRigOperations as Rig,
  AutoMovieGeometryJointRomOperations as Rom,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose as Joint,
  IAutoMovieMotionHumanJoints as Joints,
} from "@automovie/interface";

import type { ISupportInput } from "../human-support/ISupportInput";

// The first two coordinates are the free pitch and roll about the entered
// heading. Root translation is eliminated by the supporting point.
export function prepareStanceJoints(
  input: Pick<ISupportInput, "rig" | "joints">,
  selected: ReadonlySet<Bone>,
) {
  const { rig } = input;
  const skeleton = rig.skeleton!;
  const entry = new Map(input.joints.map((j) => [j.bone, j]));
  const axes = ["flexion", "abduction", "twist"] as const;
  const middle: number[] = [0, 0];
  const links = skeleton.bones.filter((item) => selected.has(item.bone)).map(
    (item) => {
      const { bone } = item;
      const constraint = rig.human
        ? Rom.readJointRomConstraint(bone, item.constraint)
        : item.constraint;
      const clamp = Rig.prepareConstraintClamp(bone, constraint, () =>
        K.swingTwistRangeOf(bone, skeleton),
      );
      const scan = constraint && Rom.prepareScanJointRom(bone, constraint);
      const base = AutoMovieHumanoidRestFrame[bone];
      const prior = entry.get(bone);
      const active = axes.filter(
        (axis) => !constraint || constraint[axis] !== null,
      );
      const from = middle.length;
      const neutral: Joint = { bone, flexion: 0, abduction: 0, twist: 0 };
      for (const axis of axes)
        neutral[axis] = prior?.[axis] ?? base?.[axis]?.neutral ?? 0;
      for (const axis of active) {
        const range = constraint?.[axis];
        middle.push(range ? (range.min + range.max) / 2 : neutral[axis]!);
      }
      return { bone, active, from, neutral, clamp, scan, base };
    },
  );
  const fixed = input.joints.filter((joint) => !selected.has(joint.bone));
  function unpack(x: readonly number[]): Joint[] {
    return links.map(({ from, active, neutral }) => {
      const joint = { ...neutral };
      for (const [j, axis] of active.entries()) joint[axis] = x[from + j]!;
      return joint;
    });
  }
  function project(x: readonly number[]): number[] {
    const values: number[] = [...x];
    const list = unpack(x);
    for (const [i, { active, clamp, from }] of links.entries()) {
      const joint = clamp(list[i]!);
      for (const [j, axis] of active.entries()) values[from + j] = joint[axis]!;
    }
    return values;
  }
  function angles(
    pitch: number,
    roll: number,
    joints: Joints.Angles,
    standing: boolean,
  ): number[] {
    const values: number[] = [pitch, roll];
    for (const { bone, active, neutral, base } of links)
      for (const axis of active)
        values.push(joints[bone]?.[axes.indexOf(axis)] ?? (standing ? (base?.[axis]?.neutral ?? 0) : neutral[axis]!));
    return values;
  }
  function valid(list: readonly Joint[]): boolean {
    let limit: number = 0;
    for (const [i, { scan }] of links.entries())
      scan?.(list[i]!, (_axis, _angle, excess) => { limit = Math.max(limit, excess); });
    return limit <= Rom.ROM_TOLERANCE;
  }
  function resolve(list: readonly Joint[]) {
    return rig.resolve!({
      skeleton: skeleton.id,
      root: null,
      joints: [...fixed, ...list],
    });
  }
  return { angles, unpack, project, middle, valid, resolve, links, fixed };
}
