import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type { IAutoMovieRigPose, IAutoMovieRigRange, IAutoMovieSkinRig } from "@automovie/interface";

import type { HumanCaptureStance } from "./HumanCaptureStance";
import type { IHumanCaptureStand } from "./IHumanCaptureStand";
import type { IHumanClinicalJoint } from "./IHumanClinicalJoint";
import { holdHumanRigValues } from "./holdHumanRigValues";
import { listHumanClinicalJoints } from "./listHumanClinicalJoints";

/**
 * Stand one person in a stance, by the ranges of the person's own joints.
 *
 * A row that names both sides reads the range of each side. A joint that the
 * body lacks or that has no range stays out, and an axis without a range at rest. Where one angle
 * narrows the range of another one, the stance stops at what is left.
 *
 * @param stand How the person stands relaxed. Without it every limb hangs straight down.
 */
export function prepareHumanCaptureStance(
  skin: Pick<IAutoMovieSkinRig, "rig" | "readings">, stand: IHumanCaptureStand = { UpperArm: 0, UpperLeg: 0, Foot: 0 },
): (stance: HumanCaptureStance) => readonly IAutoMovieRigPose.IValue[] {
  const rig: AutoMovieGeometryRigPoseOperations.INumberedRig = AutoMovieGeometryRigPoseOperations.numberRig(skin.rig);
  const numberOf = AutoMovieGeometryRigPoseOperations.prepareRigNumbers(rig.coordinates);
  const joints: ReadonlyMap<string, IHumanClinicalJoint> = new Map(
    listHumanClinicalJoints(skin, rig, numberOf).map((joint) => [joint.bone, joint]),
  );
  return (stance) => holdHumanRigValues(rig, Object.entries(stance).flatMap(
    ([name, [flexion = null, abduction = null, twist = null] = [null]]): readonly IAutoMovieRigPose.IValue[] =>
      (joints.has(name) ? [name] : [`left${name}`, `right${name}`]).flatMap((bone) => {
        const joint: IHumanClinicalJoint | undefined = joints.get(bone);
        const shares = { flexion, abduction, twist };
        const angles = (joint?.axes ?? []).flatMap((axis): readonly (readonly [string, number])[] => {
          const share: number | "relaxed" | null = shares[axis.id];
          if (share === "relaxed")
            return [[axis.id, Math.min(axis.most, Math.max(axis.least, stand[bone.replace(/^left|^right/, "") as keyof IHumanCaptureStand]))]];
          return share === null ? [] : [[axis.id, angleOf(axis, share)]];
        });
        return joint && angles.length > 0 ? joint.state(Object.fromEntries(angles)) : [];
      }),
  ), numberOf);
}

/** Degrees at a share of a range. Zero is the angle of the range nearest to clinical zero. */
function angleOf({ least, most }: IAutoMovieRigRange, share: number): number {
  const zero: number = Math.min(most, Math.max(least, 0));
  return zero + Math.abs(share) * ((share < 0 ? least : most) - zero);
}
