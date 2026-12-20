import type { IAutoMovieMotionSpacingDriven as Traffic } from "@automovie/interface";

export interface IStreetSignal extends Traffic.ISignal {
  light(time: number): Traffic.ILight["color"];
}
