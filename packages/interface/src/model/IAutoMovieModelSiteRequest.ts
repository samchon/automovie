import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Map the site from model metres into the placement frame. */
export interface IAutoMovieModelSiteRequest {
  readonly type: "site";
  readonly state: IAutoMovieModelReader.IState;
  readonly id: string;
  readonly placement: IAutoMovieTransform;
  /**
   * Share along the first site extent. Omit both shares for the frame origin.
   * Refuse an unsupported extent.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly u?: number;
  /**
   * Share along the second site extent.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly v?: number;
}
