import type {
  IAutoMovieCompilerNode,
  IAutoMovieCompilerUse,
} from "../compiler";
import type { IAutoMovieNodeChannel } from "../core/IAutoMovieNodeChannel";
import type { IAutoMovieEventTrim } from "./IAutoMovieEventTrim";
import type { IAutoMovieShot } from "./IAutoMovieShot";
import type { IAutoMovieTransition } from "./IAutoMovieTransition";
import type { IAutoMovieTrim } from "./IAutoMovieTrim";

/** One use of a shot. OpenTimelineIO 363d71e8a986 item.cpp:60–84. */
export interface IAutoMovieSequenceShot extends IAutoMovieCompilerNode {
  readonly type: "play";
  readonly shot: IAutoMovieCompilerUse<IAutoMovieShot>;
  /** Central shot-local span excluding transition handles, null for the entire source. */
  readonly trim: IAutoMovieTrim | IAutoMovieEventTrim | null;

  /**
   * Film seconds per production second. Olive 7e0e94abf661 clip.cpp:155–224.
   *
   * @exclusiveMinimum 0
   */
  readonly playbackRate: number;
  /** Outgoing blend with the next shot, null for a cut or the track end. */
  readonly transition: IAutoMovieTransition | null;
  /**
   * Require exactly one visible occurrence of each named shot event.
   *
   * Check this play after trimming and assigning events at contiguous
   * seams. A repeated play cannot satisfy this requirement on its behalf.
   * Omit or leave empty to require no events.
   */
  readonly requiredEvents?: readonly string[];
  /**
   * Match channels across the hard cut into this play.
   *
   * Each check needs an immediately preceding play without a transition.
   * Omit or leave empty to skip channel checks.
   */
  readonly continuity?: readonly IAutoMovieSequenceShot.IContinuity[];
}

export namespace IAutoMovieSequenceShot {
  /**
   * Compare the outgoing left limit and the incoming start.
   *
   * Require the same staged prop node in the same scene on both sides.
   * Refuse missing channel data or an ambiguous boundary. Never substitute
   * a rest transform or a different placement of the same model.
   *
   * The channel is that of the node itself. A body whose root matches passes
   * even when its joints do not; the reader of the edit names what it compared.
   */
  export interface IContinuity {
    readonly node: string;
    readonly component: IAutoMovieNodeChannel["path"];
    /**
     * The one link of a body of a staging that has to continue. Absent, the whole
     * body. A performance measures no link, so there it is refused.
     */
    readonly link?: string;
    /**
     * Inclusive maximum change in metres for translation, radians along the
     * shortest arc for rotation, or maximum absolute component difference
     * for dimensionless scale and weights.
     *
     * @minimum 0
     */
    readonly tolerance: number;
  }
}
