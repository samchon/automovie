import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** The chain stays in the plane in which its carrier travels. */
export interface IAutoMovieRigBendTravel {
  /** The variant. */
  readonly type: "travel";

  /** The joint that shows the turn. */
  readonly joint: string;

  /**
   * Which side of the plane's vertical the joint takes, seen along the travel,
   * and the direction that is used while the carrier rests: a unit direction in
   * the frame of the chain's first link.
   */
  readonly direction: IAutoMovieVector3;
}
