import type { IAutoMovieMotionSpacingDriven as Traffic } from "@automovie/interface";

import type { ILaneCourse } from "./ILaneCourse";
import type { IStreetSignal } from "./IStreetSignal";

export interface IStreet extends Omit<Traffic, "lanes" | "signals"> {
  readonly lanes: readonly ILaneCourse[];
  readonly signals: readonly IStreetSignal[];
}
