import type {
  IAutoMovieBuiltPlacementBody,
  IAutoMovieBuiltPlacementBodyLocator,
} from "@automovie/interface";

/*
 * One resolved body with its locator and its position in body order.
 */
export interface ISweptBody extends IAutoMovieBuiltPlacementBody {
  /*
   * The locator the body was resolved from.
   */
  locator: IAutoMovieBuiltPlacementBodyLocator;

  /*
   * Position among resolved bodies, which breaks ties and orders each pair.
   */
  index: number;
}
