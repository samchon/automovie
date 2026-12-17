import type { IAutoMovieMotionLeggedTimingBinding } from "@automovie/interface";

import type { ILeggedTransport } from "./ILeggedTransport";

/** One timing slot owned by one compiled occurrence. */
export interface ILeggedTimingGeneration {
  readonly binding: IAutoMovieMotionLeggedTimingBinding;
  readonly reader: ILeggedTransport<string, string>;
}
