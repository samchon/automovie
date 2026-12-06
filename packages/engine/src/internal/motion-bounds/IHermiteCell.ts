import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { Cubic } from "./Cubic";
import type { Scalar } from "./Scalar";

export interface IHermiteCell extends IAutoMovieMotionInterval {
  readonly epoch: Scalar;
  readonly duration: Scalar;
  readonly coefficients: Cubic;
}
