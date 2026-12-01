import type { IAutoMovieHingedArmSwivel } from "@automovie/interface";

/*
 * One bend branch with its index among `AutoMovieEngineHingedArmSwivel.branches`.
 */
export interface IHingedArmBranch extends IAutoMovieHingedArmSwivel.IStop {
  /*
   * Its index among the branches.
   */
  branch: number;
}
