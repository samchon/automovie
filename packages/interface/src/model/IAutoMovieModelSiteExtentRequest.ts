import type { IAutoMovieModelDirectionRequest } from "./IAutoMovieModelDirectionRequest";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/** Project the complete support polygon of a posed site onto a unit direction. */
export interface IAutoMovieModelSiteExtentRequest {
  readonly type: "siteExtent";
  readonly state: IAutoMovieModelReader.IState;
  /** Refuse a site without a support polygon. */
  readonly site: string;
  /** Resolve the axis or segment direction in the same pose as the site. */
  readonly along: IAutoMovieModelDirectionRequest.Direction;
}
