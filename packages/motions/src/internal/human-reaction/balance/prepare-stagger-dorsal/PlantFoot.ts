import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

import type { IStaggerDorsalPlant } from "../IStaggerDorsalPlant";

export type PlantFoot = (
  placement: IAutoMovieMotionHumanFoot.IPlacement,
) => IStaggerDorsalPlant;
