import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One axle that the body pitches about, so the coupling can follow a hitch
 * that rises or falls.
 */
export interface IArchetypeTowingSingleAxleSupport {
  /** Selects this support. */
  kind: "singleAxle";

  /**
   * The wheel centre on the axle, in the trailer's model space, metres. It
   * lies on the coupling's centreline at a positive height above the floor.
   */
  axle: IAutoMovieVector3;
}
