import type { IAutoMoviePreparedChainPlant } from "@automovie/interface";

import type { IPropsEnd as IFitHingedClosedRootsPropsEnd } from "./IPropsEnd";

/**
 * What a closed-root answer reads, each input in the frame the general search
 * holds it in.
 */
export interface IProps {
  /**
   * The chain's preparation, for the upper bone's world rotation and the
   * fixed frame between the upper and the hinged bone.
   */
  prepared: IAutoMoviePreparedChainPlant;

  /**
   * The effector joint: its clinical basis, rest frame, range and the inverse
   * of its rest rotation in the hinged bone's frame.
   */
  end: IFitHingedClosedRootsPropsEnd;
}
