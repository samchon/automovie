import type {
  IAutoMovieExportEvaluation,
  IAutoMovieExportSelection,
} from "../export";
import type { IAutoMoviePerformanceReader } from "../motion";

/** A retained performance with an optional placement selection. */
export interface IAutoMovieFilmDeliveryPerformance {
  readonly type: "performance";
  readonly performance: IAutoMoviePerformanceReader;
  readonly evaluation: IAutoMovieExportEvaluation;
  readonly placements?: IAutoMovieExportSelection["placements"];
}
