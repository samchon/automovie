import type { IAutoMovieVector3 } from "@automovie/interface";

/** A leg joint axis with its forward and reverse torque limits. */
export interface IPhysicalLegCapacityAxis {
  unit: IAutoMovieVector3;
  forward: number;
  reverse: number;
}
