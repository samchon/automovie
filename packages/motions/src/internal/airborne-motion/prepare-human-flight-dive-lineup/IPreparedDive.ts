import type {
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import type { IShapeKey as IPrepareHumanFlightDiveLineupShapeKey } from "./IShapeKey";

/** A measured hands-first entry with its line-up preparer. */
export interface IPreparedDive {
  entry: IAutoMovieMotionHumanFlight.IWaterEntryPrepared;
  prepareLineup(end: number, keys?: readonly IPrepareHumanFlightDiveLineupShapeKey[]): IAutoMovieMotionHumanPreparedPart;
}
