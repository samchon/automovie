import type {
  IAutoMovieMotionSpacingDriven as Traffic,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ILaneSample } from "./ILaneSample";

export interface ILaneCourse extends Omit<Traffic.ILane, "trajectory"> {
  readonly path: {
    straight: boolean;
    length: number;
    at(distance: number): ILaneSample;
    nearest(point: Vector): ILaneSample;
  };
}
