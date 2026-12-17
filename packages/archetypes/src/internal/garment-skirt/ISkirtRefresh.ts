import type { ISkirtPrediction } from "./ISkirtPrediction";

/** Intermediate iterate awaiting another contact query. Never a settled fit. */
export interface ISkirtRefresh {
  readonly type: "refresh";
  readonly positions: Float64Array;
  readonly steps: number;
  readonly prediction: ISkirtPrediction;
}
