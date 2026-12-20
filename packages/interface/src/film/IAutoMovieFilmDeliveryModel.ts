import type { IAutoMovieExportEvaluation } from "../export";
import type { IAutoMovieModelPublication } from "../model";

/** A retained model on its own clock. */
export interface IAutoMovieFilmDeliveryModel {
  readonly type: "model";
  readonly model: IAutoMovieModelPublication;
  readonly evaluation: IAutoMovieExportEvaluation;
}
