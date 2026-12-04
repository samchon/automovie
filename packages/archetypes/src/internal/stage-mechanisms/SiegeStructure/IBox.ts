import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One dimension-derived box, with its complete support bounds.
 */
export interface IBox {
  /*
   * Part identity.
   */
  id: string;
  /*
   * Full positive sizes, metres.
   */
  size: IAutoMovieVector3;
  /*
   * Neutral centre, model metres.
   */
  at: IAutoMovieVector3;
}
