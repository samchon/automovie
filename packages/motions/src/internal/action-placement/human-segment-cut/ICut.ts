import type { IAutoMovieMotionHumanInterruptRow } from "@automovie/interface";

/**
 * A cut of the previous action: the share of it at the cut, the rows that
 * may legalise it and the row that does, if any.
 */
export interface ICut {
  share: number;
  rows: readonly IAutoMovieMotionHumanInterruptRow[];
  row: IAutoMovieMotionHumanInterruptRow | undefined;
}
