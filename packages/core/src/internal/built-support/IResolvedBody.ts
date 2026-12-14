import type {
  IAutoMovieBuiltPlacementBody,
  IAutoMovieBuiltPlacementBodyLocator,
} from "@automovie/interface";

/*
 * One resolved body of the building, with the locator that names it.
 */
export interface IResolvedBody {
  /*
   * Declared identity retained in the report.
   */
  locator: IAutoMovieBuiltPlacementBodyLocator;

  /*
   * Resolved CPU bounds and part-box proxies.
   */
  body: IAutoMovieBuiltPlacementBody;
}
