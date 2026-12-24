import type { IAutoMovieMotionHumanBinding } from "../../command/IAutoMovieMotionHumanBinding";
import type { IAutoMovieMotionHumanComposition } from "../../command/IAutoMovieMotionHumanComposition";

/**
 * What a template returns: one action of one performer, declared and not yet
 * placed on a track.
 *
 * Hand it to a track with `AutoMovieMotionHumanChain`. A template computes no
 * pose, path or derivable time. Everything it leaves to the compiler is stated
 * in `law` and `binding`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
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
