import type { IAutoMovieMotionHumanBinding } from "../../command/IAutoMovieMotionHumanBinding";
import type { IAutoMovieMotionHumanComposition } from "../../command/IAutoMovieMotionHumanComposition";

/**
 * What a template returns: one action of one performer, declared and not yet
 * placed on a track.
 *
 * Hand it to a track with `AutoMovieMotionHumanChain`. A template computes no
 * pose, path or derivable time. Everything it leaves to the compiler is stated
 * in `law` and `binding`.
 */
export interface IAutoMovieMotionHumanPlay {
  /** The action's name. Several occurrences on one track may share it. */
  readonly name: string;

  /** The declared composition: its clock, its base, its parts and its policy. */
  readonly law: IAutoMovieMotionHumanComposition<string, string>;

  /** The inputs of this occurrence. None when the law names no input. */
  readonly binding?: IAutoMovieMotionHumanBinding<string, string>;

  /** The performer's role in an act of several. None for an independent action. */
  readonly role?: string;
}
