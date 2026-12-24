import type { IAutoMoviePlantingBranch } from "@automovie/interface";

import type { IGrowPlantingEmitProps } from "./IGrowPlantingEmitProps";

/** One grown branch, before its leaves are borne. */
export interface IGrownPlantingBranch {
  /** What the plant gives of the branch. */
  branch: IAutoMoviePlantingBranch;

  /** What the branch was grown from. */
  props: IGrowPlantingEmitProps;

  /** The grown length in metres, after any pruning. */
  length: number;

  /** Ordinals of the grown children among the grown branches, in authored order. */
  children: number[];
}
