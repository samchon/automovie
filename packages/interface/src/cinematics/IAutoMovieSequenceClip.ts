import type {
  IAutoMovieCompilerNode,
  IAutoMovieCompilerReference,
} from "../compiler";
import type { IAutoMovieSequenceClipKey } from "./IAutoMovieSequenceClipKey";
import type { IAutoMovieTrim } from "./IAutoMovieTrim";

/**
 * One use of a shot laid over the entries of a sequence.
 *
 * It is a picture only. The events and the sound of a film come from its
 * entries.
 */
export interface IAutoMovieSequenceClip extends IAutoMovieCompilerNode {
  /** A declared shot. */
  readonly shot: IAutoMovieCompilerReference<"shot">;
  /** Shot-local span to show, null for the entire source. */
  readonly trim: IAutoMovieTrim | null;
  /**
   * Film seconds per production second.
   *
   * @exclusiveMinimum 0
   */
  readonly playbackRate: number;
  /**
   * Production second at which the clip appears. It must end within the film.
   *
   * @minimum 0
   */
  readonly start: number;
  /**
   * How much of the picture under it the clip covers, and where. Linear between
   * two keys and constant outside them. Omitted, it covers all.
   *
   * @minItems 1
   */
  readonly weights?: readonly IAutoMovieSequenceClipKey[];
}
