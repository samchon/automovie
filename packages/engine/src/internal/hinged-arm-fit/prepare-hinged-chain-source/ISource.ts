import type { IAutoMovieJointAxes, IAutoMovieVector3 } from "@automovie/interface";

import type { IWorkspace as IPrepareChainFitWorkspace } from "../../motion-chain/prepare-chain-fit/IWorkspace";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "./IPrepared";

/**
 * One hinged source prepared for any target.
 */
export interface ISource {
  /**
   * The fit's chain workspace: clamp, pose writer and rig.
   */
  workspace: IPrepareChainFitWorkspace;

  /**
   * Its rest geometry and clinical domains.
   */
  prepared: NonNullable<IPrepareChainFitWorkspace["prepared"]>;

  /**
   * The root joint's clinical basis.
   */
  upperBasis: IAutoMovieJointAxes;

  /**
   * The mid joint's clinical basis.
   */
  lowerBasis: IAutoMovieJointAxes;

  /**
   * The request toward a target, model metres: its swivel chain and bend
   * branches; null when the target leaves no branch.
   */
  at(target: IAutoMovieVector3): IPrepareHingedChainSourcePrepared | null;
}
