import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { IFloorState } from "./IFloorState";

/** The way from one state of a floor route to the next one. */
export interface IFloorSegment {
  readonly start: number;
  readonly state: IFloorState;
  readonly contacts: readonly Reader.IContact[];
  readonly footfalls: readonly Reader.IFootfall[];
  readonly knots: readonly number[];
  readonly at: ISupportTrack["at"];
}
