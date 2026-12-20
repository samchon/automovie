import type { IAutoMovieFitChainToTargetProps } from "@automovie/interface";

import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";

/**
 * A source's placement at a request.
 */
export type IPlaceHingedChain = (
  request: Pick<IAutoMovieFitChainToTargetProps, "near" | "obstruction">,
  at: IPrepareHingedChainSourcePrepared,
  swivel: number,
  branch: number,
) => AutoMovieGeometryMotionKinematics.IHingedChainPlacement;
