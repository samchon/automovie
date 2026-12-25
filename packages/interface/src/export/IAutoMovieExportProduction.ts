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

  /**
   * Whether each shot gets a file of its own, or one file holds all shots and shows one
   * at a time through `KHR_node_visibility`, animated by `KHR_animation_pointer`. A
   * dissolve becomes a change of shot in its middle there, which the report names. Omit
   * it for a file per shot. A recipient without these extensions gets those too, with a
   * finding.
   */
  readonly files?: "shots" | "single";
}
