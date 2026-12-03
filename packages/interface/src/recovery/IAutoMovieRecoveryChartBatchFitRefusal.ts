import type { IAutoMovieRecoveryChartBoundaryNetwork } from "..";
import type { IAutoMovieRecoveryChartBatch } from "./IAutoMovieRecoveryChartBatch";

/** The registered chart could not complete its local map or fit. */
export interface IAutoMovieRecoveryChartBatchFitRefusal
  extends IAutoMovieRecoveryChartBatch.IBoundaryEvidence {
  /** The chart reached the local map and fit stage. */
  success: false;

  /** Discriminant: the chart's local map or fit refused. */
  type: "chart-fit-refused";

  /** The boundary network's chart before local chord refinement. */
  chart: IAutoMovieRecoveryChartBoundaryNetwork.IResult["charts"][number];

  /** No fit is available. */
  fit: null;

  /** Local chord-refinement, map or fit failure. */
  reason: string;
}
