import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import type { IMatPose } from "./IMatPose";
import { MAT_OUTCOMES } from "./MAT_OUTCOMES";
import { MAT_POSES } from "./MAT_POSES";

/** The full flexion of the performer's own joint. */
const FLEXED: IAutoMovieMotionHumanPose.IRangeShare = {
  type: "jointRange",
  share: 1,
};

/** The full extension of the performer's own joint. */
const EXTENDED: IAutoMovieMotionHumanPose.IRangeShare = {
  type: "jointRange",
  share: -1,
};

/** Both straight arms raised as far as the shoulders flex. */
const OVERHEAD: IAutoMovieMotionHumanPose.Angles = {
  leftUpperArm: [FLEXED, 0, 0],
  rightUpperArm: [FLEXED, 0, 0],
  leftLowerArm: [0, 0, 0],
  rightLowerArm: [0, 0, 0],
};

/** The plank's straight limbs, the shoulders left to the bearing palms. */
const STRAIGHT: IAutoMovieMotionHumanPose.Angles = {
  ...HumanHandShape("left", "flat"),
  ...HumanHandShape("right", "flat"),
  leftLowerArm: [5, 0, 0],
  rightLowerArm: [5, 0, 0],
  leftLowerLeg: [0, 0, 0],
  rightLowerLeg: [0, 0, 0],
  leftFoot: [0, 0, 0],
  rightFoot: [0, 0, 0],
  leftToes: [70, 0, 0],
  rightToes: [70, 0, 0],
};

/**
 * The sun salutation's postures at the ends of the performer's own ranges, as
 * Iyengar's techniques direct (Light on Yoga, 1966), in the order Jois's Surya
 * Namaskara A takes them (Yoga Mala, 1999).
 *
 * The limits give the hip's range without its coupling to the knee, so the fold
 * and the downward dog keep the pike's hips over straight legs.
 */
export const MAT_SALUTATION_POSES = {
  /** Standing with both arms overhead (Urdhva Hastasana). */
  raised: {
    prefer: {
      ...MAT_POSES.stood,
      joints: { ...MAT_POSES.stood.joints, ...OVERHEAD },
    },
  },

  /** The forward bend on straight legs, the arms hanging (Uttanasana). */
  folded: {
    prefer: {
      pitch: 90,
      roll: 0,
      joints: {
        ...STRAIGHT,
        spine: [FLEXED, 0, 0],
        chest: [FLEXED, 0, 0],
        leftUpperLeg: [90, 0, 0],
        rightUpperLeg: [90, 0, 0],
        leftToes: [0, 0, 0],
        rightToes: [0, 0, 0],
      },
    },
  },

  /** The chest lifted over straight arms, the hips low (Urdhva Mukha Svanasana). */
  upward: {
    prefer: {
      roll: 0,
      joints: {
        ...STRAIGHT,
        spine: [EXTENDED, 0, 0],
        chest: [EXTENDED, 0, 0],
        neck: [EXTENDED, 0, 0],
        leftUpperLeg: [EXTENDED, 0, 0],
        rightUpperLeg: [EXTENDED, 0, 0],
      },
    },
  },

  /** The hips high, the arms in line with the trunk (Adho Mukha Svanasana). */
  downward: {
    shape: MAT_OUTCOMES.pike.shape,
    prefer: { joints: { ...MAT_OUTCOMES.pike.prefer.joints, ...OVERHEAD } },
  },
} satisfies Readonly<Record<string, IMatPose>>;
