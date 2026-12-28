import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieStagingClearance } from "../staging/IAutoMovieStagingClearance";
import type { IAutoMovieStagingGroup } from "../staging/group/IAutoMovieStagingGroup";
import type { IAutoMovieTolerance } from "../staging/term/IAutoMovieTolerance";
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

  /** Free fall in world axes, in metres per second squared. Defaults to (0, -9.81, 0). */
  readonly gravity?: IAutoMovieVector3;

  /**
   * Allowed staging error. When omitted, defaults under
   * `IAutoMovieVisualApproximationPolicy` to `0.5` degrees, `0.005` (`0.5%`) of
   * the smallest positive local rest extent among the performance's bodies
   * (never distance from the world origin), and `0.001` seconds. If no body
   * carries a positive local extent, omitting `tolerance` reports a `missing`
   * finding at `["tolerance"]`.
   */
  readonly tolerance?: IAutoMovieTolerance;

  /** Clearance required between bodies. Omission or `null` requests no staging clearance. */
  readonly clearance?: IAutoMovieStagingClearance | null;

  /** Public ports and controls projected for `body`. */
  readonly request: IAutoMoviePartPoseRequest;
}
