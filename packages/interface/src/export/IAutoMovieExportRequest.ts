import type { IAutoMovieExportModel } from "./IAutoMovieExportModel";
import type { IAutoMovieExportProduction } from "./IAutoMovieExportProduction";
import type { IAutoMovieExportScene } from "./IAutoMovieExportScene";
import type { IAutoMovieExportSelection } from "./IAutoMovieExportSelection";

/** A serializable delivery request bound to one provider generation. */
export type IAutoMovieExportRequest =
  | IAutoMovieExportModel
  | IAutoMovieExportSelection
  | IAutoMovieExportScene
  | IAutoMovieExportProduction;
