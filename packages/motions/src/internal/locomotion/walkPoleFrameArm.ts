import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IWalkPoleFrameArm as IArm } from "./IWalkPoleFrameArm";

/**
 * An arm's bones.
 */
export function walkPoleFrameArm(side: AutoMovieHumanSide): IArm {
  return side === "left"
    ? {
        hand: "leftHand",
        lower: "leftLowerArm",
        hung: {
          leftUpperArm: [0, 0, 0],
          leftLowerArm: [0, 0, 0],
          leftHand: [0, 0, 0],
        },
      }
    : {
        hand: "rightHand",
        lower: "rightLowerArm",
        hung: {
          rightUpperArm: [0, 0, 0],
          rightLowerArm: [0, 0, 0],
          rightHand: [0, 0, 0],
        },
      };
}
