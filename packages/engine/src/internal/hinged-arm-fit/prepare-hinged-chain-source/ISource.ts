import type {
  IAutoMovieHingedArmSwivel,
  IAutoMovieJointAxes,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWorkspace as IPrepareChainFitWorkspace } from "../../motion-chain/prepare-chain-fit/IWorkspace";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "./IPrepared";
import type { IRig } from "./IRig";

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
   * The rig stage the source was prepared from.
   */
  rig: IRig;

  /**
   * The swivel geometry under the source's root frame.
   */
  geometry: IAutoMovieHingedArmSwivel.IPrepared;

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
