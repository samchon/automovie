import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IGroupSite } from "./IGroupSite";

export interface IGroupTouch extends IAutoMovieMotionInterval {
  readonly group: number;
  readonly contact: number;
  readonly a: IGroupSite;
  readonly b: IGroupSite;
}
