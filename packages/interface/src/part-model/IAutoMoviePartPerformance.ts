import type { IAutoMovieStagingGroup } from "../staging/group/IAutoMovieStagingGroup";
import type { IAutoMoviePartPoseRequest } from "./IAutoMoviePartPoseRequest";

/** Fixed-root staging request over registered part models for one playback projection. */
export interface IAutoMoviePartPerformance {
  /** Mapping from staging body id to registered `"part-model"` id at the identity transform. */
  readonly bodies: Readonly<Record<string, string>>;

  /** Ordered staging groups driving exposed controls on the listed bodies. */
  readonly statements: readonly IAutoMovieStagingGroup[];

  /** Staging body id whose model-coordinate poses are projected by `sample`. */
  readonly body: string;

  /**
   * Playback duration in seconds covering `[0, seconds]`.
   *
   * @exclusiveMinimum 0
   */
  readonly seconds: number;

  /** Public ports and controls projected for `body`. */
  readonly request: IAutoMoviePartPoseRequest;
}
