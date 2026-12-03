import type { AutoMovieHumanSide } from "@automovie/interface";

import type { ISteppingFootSide as ISide } from "./ISteppingFootSide";

export function prepareRangeSteppingFootSide(side: AutoMovieHumanSide): ISide {
  return side === "left"
    ? {
        leg: (posture) => posture.limbs.leftLeg,
        toes: (posture) => posture.joints.leftToes,
        hip: (hips) => hips.left,
        written: (posture, toes, leg) => ({
          ...posture,
          joints: { ...posture.joints, leftToes: toes },
          limbs: { ...posture.limbs, leftLeg: leg },
        }),
      }
    : {
        leg: (posture) => posture.limbs.rightLeg,
        toes: (posture) => posture.joints.rightToes,
        hip: (hips) => hips.right,
        written: (posture, toes, leg) => ({
          ...posture,
          joints: { ...posture.joints, rightToes: toes },
          limbs: { ...posture.limbs, rightLeg: leg },
        }),
      };
}
