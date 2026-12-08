import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkPoleFrameHand } from "../pole-vault/IWalkPoleFrameHand";

/**
 * A holding hand as the prop's line places it.
 */
export interface IPreparePlaceWalkPoleFrameHolding extends Pick<
  IWalkPoleFrameHand,
  "side" | "grip" | "socket"
> {
  /**
   * The hand's rotation in the prop's frame.
   */
  inverse: IAutoMovieQuaternion;

  /**
   * The unit way from the wrist toward the elbow, in the prop's frame.
   */
  forearm: IAutoMovieVector3;

  /**
   * Its grip from the carrying hand's, in the prop's frame.
   */
  arm: IAutoMovieVector3;
}
