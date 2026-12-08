import type {
  IAutoMovieMotionChain,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanChainPlaced } from "../limb-chain-placement/IHumanChainPlaced";

/**
 * A head goal solved on a posture: the chain as placed, and the reach.
 */
export interface ISolvedHumanHeadPlacement {
  opened: IAutoMovieMotionHumanPosture;
  placed: IHumanChainPlaced;
  result: IAutoMovieMotionChain.IReachResult;
}
