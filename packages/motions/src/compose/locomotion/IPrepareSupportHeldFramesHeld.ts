import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPrepareSupportHeldFramesLimb } from "./IPrepareSupportHeldFramesLimb";
import type { ISupportContactPlaced } from "../../internal/support-contacts/ISupportContactPlaced";

/*
 * A limb retained between two support keys.
 */
export interface IPrepareSupportHeldFramesHeld {
  /*
   * The limb.
   */
  limb: IPrepareSupportHeldFramesLimb;

  /*
   * The shared contact supplying the end-effector datum.
   */
  contact: ISupportContactPlaced;

  /*
   * The contact's place, world metres; null for an unnamed floor place.
   */
  at: IAutoMovieVector3 | null;
}
