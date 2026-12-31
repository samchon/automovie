import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieStagingBody } from "../staging/IAutoMovieStagingBody";
import type { IAutoMovieStagingClearance } from "../staging/IAutoMovieStagingClearance";
import type { IAutoMovieStagingBindings } from "../staging/group/IAutoMovieStagingBindings";
import type { IAutoMovieStagingGroup } from "../staging/group/IAutoMovieStagingGroup";
import type { IAutoMovieTolerance } from "../staging/term/IAutoMovieTolerance";
import type { IAutoMoviePartAttachment } from "./IAutoMoviePartAttachment";
import type { IAutoMoviePartPoseRequest } from "./IAutoMoviePartPoseRequest";
import type { IAutoMoviePartSpace } from "./IAutoMoviePartSpace";

/**
 * Full scene staging request combining a composed space, fixed or moving bodies,
 * space couplings, timed port attachments and staging groups for one playback projection.
 */
export interface IAutoMoviePartScene {
  /** Root space supplying placed occurrences, nested child spaces, layouts and opening fills. */
  readonly space: IAutoMoviePartSpace;

  /** Staged bodies, each either independent or replacing one placed occurrence in `space`. */
  readonly bodies: readonly IAutoMovieStagingBody[];

  /** Space-to-staging coupling bindings active over declared intervals. */
  readonly bindings: readonly IAutoMovieStagingBindings[];

  /** Timed port-to-port attachments and releases between independent staged bodies. */
  readonly attachments: readonly IAutoMoviePartAttachment[];

  /** Ordered staging groups driving controls and trajectories on the staged bodies. */
  readonly statements: readonly IAutoMovieStagingGroup[];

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
   * the smallest positive local rest extent among the scene's bodies (or the
   * enclosing space's local features when all bodies have zero extent, never
   * distance from the world origin), and `0.001` seconds. If neither any body
   * nor the space carries a positive local extent, omitting `tolerance` reports
   * a `missing` finding at `["tolerance"]`.
   */
  readonly tolerance?: IAutoMovieTolerance;

  /** Clearance required between bodies. Omission or `null` requests no staging clearance. */
  readonly clearance?: IAutoMovieStagingClearance | null;

  /** Staging body id whose model-coordinate poses are projected by `sample`. */
  readonly body: string;

  /** Public ports and controls projected for `body`. */
  readonly request: IAutoMoviePartPoseRequest;
}
