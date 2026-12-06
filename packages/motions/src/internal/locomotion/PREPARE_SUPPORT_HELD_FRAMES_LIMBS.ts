import { AutoMovieEngineBoneIndex } from "@automovie/engine";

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
      endAt: AutoMovieEngineBoneIndex.leftFoot,
      middle: "leftLowerLeg",
      middleAt: AutoMovieEngineBoneIndex.leftLowerLeg,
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
      endAt: AutoMovieEngineBoneIndex.rightFoot,
      middle: "rightLowerLeg",
      middleAt: AutoMovieEngineBoneIndex.rightLowerLeg,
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
      endAt: AutoMovieEngineBoneIndex.leftHand,
      middle: "leftLowerArm",
      middleAt: AutoMovieEngineBoneIndex.leftLowerArm,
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
      endAt: AutoMovieEngineBoneIndex.rightHand,
      middle: "rightLowerArm",
      middleAt: AutoMovieEngineBoneIndex.rightLowerArm,
      reference: ({ joints }) => ({
        upper: joints.rightUpperArm ?? ZERO,
        lower: joints.rightLowerArm ?? ZERO,
      }),
      written: (limbs, goal) => ({ ...limbs, rightArm: goal }),
    },
  ];
