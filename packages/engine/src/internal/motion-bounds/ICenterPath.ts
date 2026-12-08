import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AxisReader } from "./AxisReader";
import type { FractionVector } from "./FractionVector";

export interface ICenterPath {
  readonly interval: IAutoMovieMotionInterval;
  at(t: number): FractionVector | undefined;
  readonly axis?: AxisReader;
}
