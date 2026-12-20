import type { IAutoMovieMotionMoved } from "@automovie/interface";

/** All planted legs respond together to a shift of the trunk. */
export interface IRecurringForm {
  readonly body: IAutoMovieMotionMoved.IBody;
  readonly support: boolean;
  readonly turns: readonly string[];
}
