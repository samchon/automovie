import type { IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieCoreMotionOrbit } from "../../motion/trajectory/AutoMovieCoreMotionOrbit";
import type { IOrbitAscentRefusal } from "./IOrbitAscentRefusal";

export type IOrbitAscentResult =
  | IAutoMovieResult.ISuccess<AutoMovieCoreMotionOrbit.IAscentPlan, never>
  | IOrbitAscentRefusal;
