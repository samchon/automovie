import type { IAutoMovieMesh } from "@automovie/interface";

/*
 * One mesh part in the model frame with its box.
 */
export interface IPlacedPart {
  /*
   * Part id.
   */
  id: string;

  /*
   * The part's mesh with positions in the model frame.
   */
  mesh: IAutoMovieMesh;

  /*
   * Componentwise minimum of the placed positions.
   */
  low: number[];

  /*
   * Componentwise maximum of the placed positions.
   */
  high: number[];
}
