import type { IAutoMovieAffordance } from "@automovie/interface";

/**
 * A named affordance a station requires.
 */
export interface IWanted {
  /**
   * The affordance's id.
   */
  id: string;

  /**
   * The kind it must have.
   */
  kind: IAutoMovieAffordance["kind"];
}
