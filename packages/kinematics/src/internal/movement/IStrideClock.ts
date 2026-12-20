import type {
  IAutoMovieMotionLegged as Legged,
  IAutoMovieMotionLeggedTimingBinding as Timing,
} from "@automovie/interface";

import type { IRoute } from "./IRoute";

export interface IStrideClock extends Omit<Legged.IPlan, "cycle"> {
  readonly route: IRoute;
  readonly start: number;
  readonly end: number;
  readonly period: number;
  readonly gait: NonNullable<Timing.ICourse["table"]["gaits"][string]>;
}
