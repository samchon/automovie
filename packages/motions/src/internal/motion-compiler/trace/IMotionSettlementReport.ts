import type { IAutoMovieMotionError } from "@automovie/interface";

/** Receive the decisions already made for one settlement. */
export interface IMotionSettlementReport {
  readonly published: (time: number | undefined) => void;
  readonly filtered: (time: number) => void;
  readonly errors: (
    errors: readonly IAutoMovieMotionError[],
    previewDuration?: number,
  ) => void;
}
