import type { IAutoMovieStagingBody } from "../staging/IAutoMovieStagingBody";
import type { IAutoMovieStagingBindings } from "../staging/group/IAutoMovieStagingBindings";
import type { IAutoMovieStagingGroup } from "../staging/group/IAutoMovieStagingGroup";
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

  /** Staging body id whose model-coordinate poses are projected by `sample`. */
  readonly body: string;

  /** Public ports and controls projected for `body`. */
  readonly request: IAutoMoviePartPoseRequest;
}
