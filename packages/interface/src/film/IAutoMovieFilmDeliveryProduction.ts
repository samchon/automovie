import type {
  IAutoMovieExportProduction,
  IAutoMovieExportTimeline,
} from "../export";
import type { IAutoMovieProductionReader } from "./IAutoMovieProductionReader";

/** A retained production and its optional editorial media. */
export interface IAutoMovieFilmDeliveryProduction {
  readonly type: "production";
  readonly production: IAutoMovieProductionReader;
  readonly evaluation: IAutoMovieExportProduction["evaluation"];
  /** Omit when no editorial timeline is requested. */
  readonly media?: IAutoMovieExportTimeline["media"];
}
