import type { IAutoMovieHumanHairPathPoint } from "./IAutoMovieHumanHairPathPoint";
import type { IAutoMovieHumanHairRope } from "./IAutoMovieHumanHairRope";
import type { IAutoMovieHumanScalpPoint } from "./IAutoMovieHumanScalpPoint";

/**
 * Named lock that leads the hair around its root.
 *
 * Hair between locks blends the locks nearest to it on its side of the part, so
 * a few locks lead a whole scalp.
 */
export interface IAutoMovieHumanHairLock {
  /** Name of the lock, unique in its style. */
  name: string;

  /** Whether the lock stands where it is written or on the other side as well. */
  side: "both" | "one";

  /** Where the lock leaves the scalp. */
  root: IAutoMovieHumanScalpPoint;

  /**
   * Points that the lock runs through after its root. Without one it leaves the
   * scalp at its rise and falls by its weight.
   */
  path: readonly IAutoMovieHumanHairPathPoint[];

  /**
   * Length as a share of the hair's length, zero for a shaved place.
   *
   * @minimum 0
   * @maximum 4
   */
  length: number;

  /**
   * Angle between the hair and the skin at the root, degrees.
   *
   * @minimum 0
   * @maximum 90
   */
  rise: number;

  /**
   * Share of its length that stands against its weight. The lock follows its
   * path in any case. Past the path it goes straight on up to this share, and
   * then it falls.
   *
   * @minimum 0
   * @maximum 1
   */
  hold: number;

  /**
   * Turn of the ends toward the head over the last third of the lock, degrees,
   * negative away from the head.
   *
   * @minimum -360
   * @maximum 360
   */
  turn: number;

  /**
   * Width of the locks that the hair falls in here, millimetres.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * How far the hair of a lock draws together toward its tip, from zero for
   * loose hair to one for a point.
   *
   * @minimum 0
   * @maximum 1
   */
  gather: number;

  /**
   * How much shorter some locks end than others, as a share of the length.
   *
   * @minimum 0
   * @maximum 1
   */
  stagger: number;

  /**
   * Share of the follicles that grow here, zero for a bald place.
   *
   * @minimum 0
   * @maximum 1
   */
  weight: number;

  /** Name of the tie that the lock runs to, null for free hair. */
  tie: string | null;

  /** How the hair of each lock is bound, null for open hair. */
  rope: IAutoMovieHumanHairRope | null;

  /**
   * Whether hair beside the path joins the lock along the whole way, as in a
   * cornrow, instead of hanging in locks of its own.
   */
  row: boolean;
}
