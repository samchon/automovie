import type { AutoMovieHumanoidBone } from "./AutoMovieHumanoidBone";
import type { IAutoMovieHelperFollowTerm } from "./IAutoMovieHelperFollowTerm";

/**
 * The shares of a humanoid bone's clinical angles a helper adds to its own, as
 * an eyelid follows its eye.
 *
 * A lid can follow its eye down by another share than up, and one turn of the
 * eye can move the lid on several axes. A term therefore names a source axis, a
 * helper axis and one share for each sign of the source angle, and terms add.
 * The source angles are the pose's, after gaze and expression joints are
 * resolved, so a lid follows its eye whether a pose or a channel turned it.
 *
 * @todo Waits for the engine's one skin over joint identifiers, with
 *   correctives of any coordinate. Then that skin, or a query its generator
 *   registers, replaces this type.
 */
export interface IAutoMovieHelperFollow {
  /** Humanoid bone whose pose angles the helper follows. */
  source: AutoMovieHumanoidBone;

  /** The shares added; an empty list follows nothing. */
  terms: IAutoMovieHelperFollowTerm[];
}
