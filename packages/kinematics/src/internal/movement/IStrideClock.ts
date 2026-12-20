import type {
  IAutoMovieMotionLegged as Legged,
  IAutoMovieMotionLeggedTimingBinding as Timing,
} from "@automovie/interface";

import type { IRoute } from "./IRoute";

export interface IStrideClock extends Omit<Legged.IPlan, "cycle"> {
  /** Each stride owns its cadence and contact phases when changing gaits. */
  readonly contacts?: readonly (readonly { start: number; duration: number }[])[];
  /** Leader entry and the delay before the companion starts walking. */
  readonly companion?: { readonly start: number; readonly delay: number };
  readonly route: IRoute;
  readonly start: number;
  readonly end: number;
  readonly period: number;
  readonly gait: NonNullable<Timing.ICourse["table"]["gaits"][string]>;
}
