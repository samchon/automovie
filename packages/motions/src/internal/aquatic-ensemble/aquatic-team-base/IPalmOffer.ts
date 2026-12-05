import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareTransfer } from "./prepareTransfer";

/**
 * Fixed plan-time placement and pose offer of one supporting hand.
 */
export interface IPalmOffer {
  /**
   * The supporting arm's posture field.
   */
  limb: "leftArm" | "rightArm";

  /**
   * The index of its hand bone.
   */
  hand: number;

  /**
   * The index of its lower arm bone.
   */
  lower: number;

  /**
   * Its horizontal set position on the beat, world metres.
   */
  at: IAutoMovieVector3;

  /**
   * Its turn onto the offered palm, by the palm's offset and facing.
   */
  transfer: ReturnType<typeof prepareTransfer>;

  /**
   * The offset of its elbow's bend from the offered palm, world metres.
   */
  elbow: IAutoMovieVector3;
}
