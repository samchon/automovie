import type { IAutoMovieVector3 } from "@automovie/interface";

import { type IVehicleRollGridInput } from "../vehicleRoll";
import type { IFrame } from "./IFrame";

export interface ISlides {
  knots: readonly number[];
  frame(distance: number): IFrame | undefined;
  factor(
    centre: IAutoMovieVector3,
    rolling: (state: IVehicleRollGridInput) => number,
  ): (state: IVehicleRollGridInput) => number;
}
