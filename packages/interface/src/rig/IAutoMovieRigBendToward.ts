import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** A joint of the chain stays toward one direction of the carrier. */
export interface IAutoMovieRigBendToward {
  /** The variant. */
  readonly type: "toward";

  /** The joint that shows the turn. */
  readonly joint: string;

  /** Unit direction in the frame of the chain's first link. */
  readonly direction: IAutoMovieVector3;
}
