import type { IPlainRange } from "./IPlainRange";

/** The derivatives of a track by the parameter over a stretch of one piece. */
export interface ITrackRanges {
  readonly first: IPlainRange;
  readonly second: IPlainRange;
  readonly third: IPlainRange;
}
