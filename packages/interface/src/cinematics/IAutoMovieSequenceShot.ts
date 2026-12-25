import type {
  IAutoMovieCompilerNode,
  IAutoMovieCompilerUse,
} from "../compiler";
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
  /**
   * What the hard cut into this play does to the subjects that both shots declare.
   *
   * A statement that does not hold is a finding. Two subjects that change their
   * side or their order without a statement are a warning, so state a crossing of
   * the line that is meant. The edit plays as it is.
   */
  readonly cut?: readonly IAutoMovieSequenceShot.ICutRule[];
}

export namespace IAutoMovieSequenceShot {
  /** One statement about a cut, over the measures of `IAutoMovieFilmCutMeasure`. */
  export type ICutRule = ICutPairRule | ICutSubjectRule;

  /** Whether the cut changes how two subjects stand to the camera. */
  export interface ICutPairRule {
    /** `side` of the line of both on which the camera stands, or their `order` across the picture. */
    readonly type: "side" | "order";
    /** Ids of two subjects, in any order. */
    readonly between: readonly [string, string];
    /** True where the cut has to change it, false where it has to stay. */
    readonly changes: boolean;
  }

  /** How far the cut may change the picture of one subject. */
  export interface ICutSubjectRule {
    /** `size` in doublings of the height, negative where it shrinks, or `turn` of the camera about the subject in radians. */
    readonly type: "size" | "turn";
    /** Id of the subject. */
    readonly of: string;
    /** Inclusive least change. Absent, no limit. */
    readonly minimum?: number;
    /** Inclusive greatest change. Absent, no limit. */
    readonly maximum?: number;
  }

  /**
   * Compare the outgoing left limit and the incoming start.
   *
   * Both plays show the same scene, and the body has the same rig on both sides.
   * Every link or channel of it is compared, and the reader of the edit names the
   * one that changes most. A body that cannot be compared is a finding. A rest
   * pose never stands in for it.
   */
  export interface IContinuity {
    /** Id of the body in the staging. */
    readonly node: string;
    /** Place or turn of the links, or the values of the channels. */
    readonly component: "translation" | "rotation" | "weights";
    /** The one link that has to continue. Absent, the whole body. Weights have no link. */
    readonly link?: string;
    /**
     * Inclusive maximum change in metres for translation, radians along the
     * shortest arc for rotation, or in the unit of the channel for weights.
     *
     * @minimum 0
     */
    readonly tolerance: number;
  }
}
