import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

/**
 * The index of the limb a part belongs to (`ISupportContactPlaced.limb`).
 */
export function limbOf(part: IAutoMovieMotionHumanSupport.Part): number {
  switch (part) {
    case "leftFoot":
    case "leftKnee":
      return 0;
    case "rightFoot":
    case "rightKnee":
      return 1;
    case "leftHand":
      return 2;
    case "rightHand":
      return 3;
    case "seat":
      return 4;
    case "back":
      return 5;
    case "front":
      return 6;
  }
}
