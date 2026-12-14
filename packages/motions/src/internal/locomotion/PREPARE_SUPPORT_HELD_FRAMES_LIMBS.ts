import { AutoMovieCoreBoneIndex } from "@automovie/core";

import { ZERO_TUPLE as ZERO } from "../reference-frames/ZERO_TUPLE";
import type { IPrepareSupportHeldFramesLimb } from "./IPrepareSupportHeldFramesLimb";

/**
 * The limbs a support can hold, by `ISupportContactPlaced.limb`.
 */
export const PREPARE_SUPPORT_HELD_FRAMES_LIMBS: readonly IPrepareSupportHeldFramesLimb[] =
  [
    {
      limb: "leftLeg",
      foot: true,
      end: "leftFoot",
      endAt: AutoMovieCoreBoneIndex.leftFoot,
      middle: "leftLowerLeg",
      middleAt: AutoMovieCoreBoneIndex.leftLowerLeg,
      reference: ({ joints }) => ({
        upper: joints.leftUpperLeg ?? ZERO,
        lower: joints.leftLowerLeg ?? ZERO,
      }),
      written: (limbs, goal) => ({ ...limbs, leftLeg: goal }),
    },
    {
      limb: "rightLeg",
      foot: true,
      end: "rightFoot",
      endAt: AutoMovieCoreBoneIndex.rightFoot,
      middle: "rightLowerLeg",
      middleAt: AutoMovieCoreBoneIndex.rightLowerLeg,
      reference: ({ joints }) => ({
        upper: joints.rightUpperLeg ?? ZERO,
        lower: joints.rightLowerLeg ?? ZERO,
      }),
      written: (limbs, goal) => ({ ...limbs, rightLeg: goal }),
    },
    {
      limb: "leftArm",
      foot: false,
      end: "leftHand",
      endAt: AutoMovieCoreBoneIndex.leftHand,
      middle: "leftLowerArm",
      middleAt: AutoMovieCoreBoneIndex.leftLowerArm,
      reference: ({ joints }) => ({
        upper: joints.leftUpperArm ?? ZERO,
        lower: joints.leftLowerArm ?? ZERO,
      }),
      written: (limbs, goal) => ({ ...limbs, leftArm: goal }),
    },
    {
      limb: "rightArm",
      foot: false,
      end: "rightHand",
      endAt: AutoMovieCoreBoneIndex.rightHand,
      middle: "rightLowerArm",
      middleAt: AutoMovieCoreBoneIndex.rightLowerArm,
      reference: ({ joints }) => ({
        upper: joints.rightUpperArm ?? ZERO,
        lower: joints.rightLowerArm ?? ZERO,
      }),
      written: (limbs, goal) => ({ ...limbs, rightArm: goal }),
    },
  ];
