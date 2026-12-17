import type { IAutoMovieExportFrame } from "./IAutoMovieExportFrame";
import type { IAutoMovieExportOptions } from "./IAutoMovieExportOptions";
import type { IAutoMovieExportRange } from "./IAutoMovieExportRange";

/** A production sampled on its exact output frame clock. */
export interface IAutoMovieExportProduction extends IAutoMovieExportOptions {
  /** Subject kind. */
  readonly type: "production";

  /** Production ID in the pinned generation. */
  readonly production: string;

  /** Frame or interval after all editorial time mappings. */
  readonly evaluation: IAutoMovieExportFrame | IAutoMovieExportRange;
}
