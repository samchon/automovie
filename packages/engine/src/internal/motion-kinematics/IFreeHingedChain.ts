import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";

import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";

/**
 * A source's free angles at a request.
 */
export type IFreeHingedChain = (
  at: IPrepareHingedChainSourcePrepared,
  swivel: number,
  branch: number,
) => AutoMovieEngineMotionKinematics.IHingedChainFreeFit;
