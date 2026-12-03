import type {
  IAutoMovieRecoveryChartBoundaryNetwork,
  IAutoMovieRecoveryChartSurface,
} from "..";
import type { IAutoMovieRecoveryChartBatch } from "./IAutoMovieRecoveryChartBatch";

/** The registered chart returned its computed fit. */
export interface IAutoMovieRecoveryChartBatchFitted
  extends IAutoMovieRecoveryChartBatch.IBoundaryEvidence {
  /** Local chord refinement, mapping and fitting produced a receipt. */
  success: true;

  /** The chart with refined boundary chords and physical vertex keys. */
  chart: IAutoMovieRecoveryChartBoundaryNetwork.IResult["charts"][number];

  /** Read the fit's own qualification and the boundary receipt independently. */
  fit: IAutoMovieRecoveryChartSurface.IFitResult;

  /** No local failure prevented this fit receipt. */
  reason: null;
}
