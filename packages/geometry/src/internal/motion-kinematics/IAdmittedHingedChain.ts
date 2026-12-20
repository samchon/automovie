import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";

/**
 * The swivels every joint range of a source admits at a request, by branch.
 */
export type IAdmittedHingedChain = (
  at: IPrepareHingedChainSourcePrepared,
  pole: IAutoMovieVector3,
) => AutoMovieGeometryMotionKinematics.IHingedChainAdmission[];
