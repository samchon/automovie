import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";

import type { AutoMovieEngineMotionOrbit } from "../../motion/AutoMovieEngineMotionOrbit";
import type { IOrbitAscentRefusal } from "./IOrbitAscentRefusal";

export type IOrbitAscentResult =
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionOrbit.IAscentPlan>
  | IOrbitAscentRefusal;
