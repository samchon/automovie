import type { AutoMovieCoreMotionKinematics } from "../../motion/evaluation/AutoMovieCoreMotionKinematics";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";

/**
 * A source's free angles at a request.
 */
export type IFreeHingedChain = (
  at: IPrepareHingedChainSourcePrepared,
  swivel: number,
  branch: number,
) => AutoMovieCoreMotionKinematics.IHingedChainFreeFit;
