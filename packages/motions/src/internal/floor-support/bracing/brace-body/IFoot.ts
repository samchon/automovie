import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A foot's ankle and whether it is planted.
 */
export interface IFoot {
  /**
   * The ankle, world metres.
   */
  ankle: IAutoMovieVector3;

  /**
   * Whether the foot is planted.
   */
  planted: boolean;
}
