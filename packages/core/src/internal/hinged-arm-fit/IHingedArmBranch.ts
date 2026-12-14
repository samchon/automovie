import type { IAutoMovieHingedArmSwivel } from "@automovie/interface";

/**
 * One bend branch with its index among `IAutoMovieHingedArmSwivel.IPreparedTarget.branches`.
 */
export interface IHingedArmBranch extends IAutoMovieHingedArmSwivel.IStop {
  /**
   * Its index among the branches.
   */
  branch: number;
}
