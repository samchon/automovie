import type { IAutoMovieModel } from "@automovie/interface";

import type { IHumanAppearanceFinding } from "./IHumanAppearanceFinding";
import type { IHumanAppearanceLoss } from "./IHumanAppearanceLoss";

/** One appearance resolved into a self-contained model. */
export interface IHumanAppearanceModel {
  /**
   * The prepared model with its appearance. Unchanged parts are the prepared
   * ones, and no array of either model is written again.
   */
  readonly model: IAutoMovieModel;

  /** Qualities the model cannot carry. Empty means every one is carried. */
  readonly losses: readonly IHumanAppearanceLoss[];

  /**
   * Where the model departs from what was asked, or shows something that cannot be
   * right. The person is drawn all the same.
   */
  readonly findings: readonly IHumanAppearanceFinding[];
}
