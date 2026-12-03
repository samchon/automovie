import type { IAutoMovieRecoveryChartBatch } from "./IAutoMovieRecoveryChartBatch";

/** The chart could not bind to a boundary network, even independently. */
export interface IAutoMovieRecoveryChartBatchNetworkRefusal
  extends IAutoMovieRecoveryChartBatch.IBoundaryEvidence {
  /** The boundary network never produced a chart. */
  success: false;

  /** Discriminant: the boundary network refused the chart. */
  type: "boundary-network-refused";

  /** There is no registered chart. */
  chart: null;

  /** Fitting did not start. */
  fit: null;

  /** Boundary admission failure. */
  reason: string;

  /** The shared network failed. */
  sharedBoundaryQualified: false;

  /** No displacement measurement was available for the failed chart. */
  networkMaximumPointChangeMm: 0;
}
