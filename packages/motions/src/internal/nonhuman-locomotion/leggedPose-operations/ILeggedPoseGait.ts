import type { IAutoMovieGaitTable } from "@automovie/interface";

/** Body and swing constants shared by all strides of one gait. */
export interface ILeggedPoseGait {
  minimum: number;
  bob: number;
  bobRate: number;
  nodHalf: number;
  nodTiming: IAutoMovieGaitTable.INod["timing"];
  rises: readonly number[];
  fold: IAutoMovieGaitTable.IPair<string>;
}
