import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreMotionKinematics } from "../../motion/evaluation/AutoMovieCoreMotionKinematics";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";

/**
 * The swivels every joint range of a source admits at a request, by branch.
 */
export type IAdmittedHingedChain = (
  at: IPrepareHingedChainSourcePrepared,
  pole: IAutoMovieVector3,
) => AutoMovieCoreMotionKinematics.IHingedChainAdmission[];
