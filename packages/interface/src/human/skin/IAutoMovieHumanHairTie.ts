import type { IAutoMovieHumanHairRope } from "./IAutoMovieHumanHairRope";
import type { IAutoMovieHumanScalpPoint } from "./IAutoMovieHumanScalpPoint";

/** Place where locks are gathered, with the tail beyond it. */
export interface IAutoMovieHumanHairTie {
  /** Name that the gathered locks refer to, unique in its style. */
  name: string;

  /** Direction of the tie from the middle of the head. */
  place: IAutoMovieHumanScalpPoint;

  /**
   * Distance of the tie off the skin, millimetres.
   *
   * @minimum 0
   * @maximum 500
   */
  off: number;

  /**
   * Radius of the hair in the tie, millimetres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;

  /**
   * Radius of the tail where it is fullest, millimetres. A wound tail has this
   * radius all along.
   *
   * @exclusiveMinimum 0
   */
  tail: number;

  /** Strands that the tail is laid in, null for a loose one. */
  rope: IAutoMovieHumanHairRope | null;

  /**
   * Radius of the bun that the tail is wound to, millimetres, null for a tail
   * that hangs.
   *
   * @exclusiveMinimum 0
   */
  bun: number | null;
}
