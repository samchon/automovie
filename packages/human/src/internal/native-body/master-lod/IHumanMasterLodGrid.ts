import type { IAutoMovieConstructionRealization } from "@automovie/interface";

/** Display budgets before placement, with trunk intervals in reference metres. */
export interface IHumanMasterLodGrid extends IAutoMovieConstructionRealization.IFaceGrid {
  /** Each named child centres a copy of the interval on its evaluated host port. */
  windows?: readonly (IAutoMovieConstructionRealization.IFaceGridWindow & {
    readonly ports?: readonly string[];
  })[];
}
