import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IOperateHandFramePlace } from "./IOperateHandFramePlace";

/**
 * The record of `IOperateHandFrame`'s site.
 */
export type IOperateHandFrame = {
  place: IOperateHandFramePlace;
  forward: IAutoMovieVector3;
};
