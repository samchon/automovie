import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** One root of a bob as its comb sees it, about the scalp's own centre. */
export interface IHumanBobRoot {
  /** Leftward, backward and upward offset from the centre, metres. */
  readonly offset: AutoMovieVector3Tuple;

  /** Angle from the crown, degrees. */
  readonly polar: number;

  /** Bearing from the front, positive toward the wearer's left, degrees. */
  readonly bearing: number;

  /** Side of the parting the hair is combed to, 1 for the wearer's left. */
  readonly side: -1 | 1;

  /** Layer order, zero under at the nape and one over at the crown. */
  readonly layer: number;

  /** Bearing the comb leaves the face at, degrees. */
  readonly exit: number;
}
