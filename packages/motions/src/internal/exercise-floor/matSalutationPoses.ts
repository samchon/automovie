import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanLimits,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { GET_UP_POSES } from "../floor-support/recovery/GET_UP_POSES";
import { MAT_POSES } from "./MAT_POSES";

type Pose = IAutoMovieMotionHumanLieDown.IPose;

/**
 * The sun salutation's four postures at the ends of the performer's own
 * ranges, as Iyengar's techniques direct (Light on Yoga, 1966), in the order
 * Jois's Surya Namaskara A takes them (Yoga Mala, 1999):
 *
 * - `raised`: standing with both straight arms at the shoulders' full flexion
 *   overhead (Urdhva Hastasana);
 * - `folded`: the standing forward bend on straight legs (Uttanasana), the
 *   pelvis pitched over upright thighs by the hips' flexion as far as the
 *   pike folds straight legs, since the limits give the hip's range with no
 *   coupling to the knee, and a straight-legged fold to the hips' full
 *   flexion overreaches the hamstrings of an untrained body. The lumbar
 *   spine and the chest share the rest of the trunk's hang by their ranges,
 *   and the arms hang from the shoulders toward the floor, where the palms
 *   are set flat;
 * - `upward`: the upward dog on the palms and toes, with the hips at their
 *   full extension and the legs level. The lumbar spine, the chest and the
 *   neck are at their full extension, and the straight arms are plumb under
 *   the shoulders (Urdhva Mukha Svanasana);
 * - `downward`: the downward dog on the pike's legs and pitch, the straight
 *   arms at the shoulders' full flexion in line with the trunk (Adho Mukha
 *   Svanasana). The heels stay where the pike leaves them: lowering them
 *   folds straight legs further at the hips than the hamstrings let an
 *   untrained body, and the limits give the hip's range with no coupling to
 *   the knee.
 *
 * @param limits The performer's joint ranges.
 * @returns The four postures.
 * @throws {AutoMovieMotionHumanRefusal} `parameter` on `body` when the body
 *   leaves free a range these postures reach the end of: a free range has no
 *   end (`IAutoMovieMotionHumanLimits`: an absent bone, or `-Infinity` to
 *   `Infinity`).
 */
export function matSalutationPoses(limits: IAutoMovieMotionHumanLimits): {
  raised: Pose;
  folded: Pose;
  upward: Pose;
  downward: Pose;
} {
  /** One end of a joint's flexion range, refused when the range is free. */
  const end = (bone: AutoMovieHumanoidBone, side: "maximum" | "minimum"): number => {
    const value: number | undefined = limits.joints[bone]?.flexion[side];
    if (value === undefined || value === Infinity || value === -Infinity)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "body",
        value: bone,
        reason: `the sun salutation takes the ${bone}'s flexion to the end of its range, which this body leaves free`,
        fix: "give the body a bounded range for that joint",
      });
    return value;
  };
  const left: number = end("leftUpperArm", "maximum");
  const right: number = end("rightUpperArm", "maximum");
  const spine: number = end("spine", "minimum");
  const chest: number = end("chest", "minimum");
  const neck: number = end("neck", "minimum");
  // Both hips reach the smaller extension, so the legs stay together.
  const extended: number = Math.max(end("leftUpperLeg", "minimum"), end("rightUpperLeg", "minimum"));
  const spread: number = MAT_POSES.plank.joints.leftUpperArm![1];
  const overhead: Pose["joints"] = {
    leftUpperArm: [left, 0, 0],
    rightUpperArm: [right, 0, 0],
    leftLowerArm: [0, 0, 0],
    rightLowerArm: [0, 0, 0],
  };
  // The legs lie level, so the pelvis pitches by their extension from it,
  // and the chest above it by the spine's and chest's own; straight arms
  // plumb under the shoulders flex by the chest's pitch.
  const pelvis: number = 90 + extended;
  const plumb: number = pelvis + spine + chest;
  // Folded, the pelvis pitches by the hips' flexion over upright thighs, no
  // further than the pike folds straight legs, and the spine and the chest
  // share the rest of a half turn by their ranges, so the trunk hangs as near
  // plumb as they reach; arms hanging plumb flex by the trunk's whole pitch.
  const hips: number = Math.min(
    end("leftUpperLeg", "maximum"),
    end("rightUpperLeg", "maximum"),
    MAT_POSES.pike.joints.leftUpperLeg![0],
  );
  const lumbar: number = end("spine", "maximum");
  const thoracic: number = end("chest", "maximum");
  const bend: number = Math.min(Math.max(0, 180 - hips), lumbar + thoracic);
  const hang: number = hips + bend;
  return {
    raised: {
      ...GET_UP_POSES.stood,
      joints: { ...GET_UP_POSES.stood.joints, ...overhead },
    },
    folded: {
      pitch: hips,
      roll: 0,
      joints: {
        ...MAT_POSES.plank.joints,
        spine: [(bend * lumbar) / (lumbar + thoracic), 0, 0],
        chest: [(bend * thoracic) / (lumbar + thoracic), 0, 0],
        leftUpperArm: [Math.min(left, hang), 5, 0],
        rightUpperArm: [Math.min(right, hang), 5, 0],
        leftUpperLeg: [hips, 0, 0],
        rightUpperLeg: [hips, 0, 0],
        leftToes: [0, 0, 0],
        rightToes: [0, 0, 0],
      },
    },
    upward: {
      pitch: pelvis,
      roll: 0,
      joints: {
        ...MAT_POSES.plank.joints,
        spine: [spine, 0, 0],
        chest: [chest, 0, 0],
        neck: [neck, 0, 0],
        leftUpperArm: [plumb, spread, 0],
        rightUpperArm: [plumb, spread, 0],
        leftUpperLeg: [extended, 0, 0],
        rightUpperLeg: [extended, 0, 0],
      },
    },
    downward: {
      ...MAT_POSES.pike,
      joints: { ...MAT_POSES.pike.joints, ...overhead },
    },
  };
}
