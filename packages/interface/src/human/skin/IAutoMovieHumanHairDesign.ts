import type { IAutoMovieHumanHairHem } from "./IAutoMovieHumanHairHem";
import type { IAutoMovieHumanHairLock } from "./IAutoMovieHumanHairLock";
import type { IAutoMovieHumanHairPart } from "./IAutoMovieHumanHairPart";
import type { IAutoMovieHumanHairTie } from "./IAutoMovieHumanHairTie";

/**
 * Hairstyle as data, for any head.
 *
 * Places are angles round the head and distances off its skin, and lengths are
 * shares of the hair's length. Curl, colour and hairline belong to the hair and
 * not to the style.
 */
export interface IAutoMovieHumanHairDesign {
  /** Partings. */
  parts: readonly IAutoMovieHumanHairPart[];

  /**
   * Locks that lead the hair. The whole scalp follows them.
   *
   * @minItems 1
   */
  locks: readonly IAutoMovieHumanHairLock[];

  /** Places where locks are gathered. */
  ties: readonly IAutoMovieHumanHairTie[];

  /** Level at which the hair is cut, null for hair of the locks' own lengths. */
  hem: IAutoMovieHumanHairHem | null;

  /**
   * Share of hairs that leave their lock.
   *
   * @minimum 0
   * @maximum 1
   */
  loose: number;
}
