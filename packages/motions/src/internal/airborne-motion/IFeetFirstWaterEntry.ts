import type { IAutoMovieMotionHumanFlight } from "@automovie/interface";

import type { IFeetFirstWaterPatch } from "./IFeetFirstWaterPatch";

export interface IFeetFirstWaterEntry extends Omit<
  IAutoMovieMotionHumanFlight.IDive,
  "water"
> {
  water: IFeetFirstWaterPatch;
}
