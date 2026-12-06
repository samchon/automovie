import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Where one angular ray meets the cavity and the outside of the body, metres.
 */
export interface IWasherDrumStation {
  /**
   * The ray's point on the polygonal cavity.
   */
  interior: IAutoMovieVector3;

  /**
   * The ray's point on the rectangular outside.
   */
  exterior: IAutoMovieVector3;
}
