import type { IAutoMovieMotionLinearSpeedBound } from "@automovie/interface";

import type { ICenterPath } from "./ICenterPath";

export interface IRigidCenterPath extends ICenterPath {
  readonly type: "rigid";
  readonly bounds: readonly IAutoMovieMotionLinearSpeedBound[];
}
