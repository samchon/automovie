import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Map the site from model metres into the placement frame. */
export interface IAutoMovieModelSiteRequest {
  readonly type: "site";
  readonly state: IAutoMovieModelReader.IState;
  readonly id: string;
  readonly placement: IAutoMovieTransform;
}
