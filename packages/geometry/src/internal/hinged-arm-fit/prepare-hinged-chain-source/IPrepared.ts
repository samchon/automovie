import type {
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieJointAxes,
} from "@automovie/interface";

import type { IWorkspace as IPrepareChainFitWorkspace } from "../../motion-chain/prepare-chain-fit/IWorkspace";

/**
 * One prepared hinged request.
 */
export interface IPrepared {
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
   * The swivel chain toward the request's target.
   */
  chain: IAutoMovieHingedChainGeometry;

  /** The same target geometry that yielded the bend branches. */
  posed: IAutoMovieHingedArmSwivel.IPreparedTarget;

  /**
   * The bend branches in `IAutoMovieHingedArmSwivel.IPreparedTarget.branches` order, at least one.
   */
  branches: IAutoMovieHingedArmSwivel.IStop[];
}
