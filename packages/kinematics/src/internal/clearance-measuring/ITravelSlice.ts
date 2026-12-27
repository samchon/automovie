import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";

/** The link travel, its findings and the laws that hold on one side of a cut. */
export interface ITravelSlice {
  readonly travel: AutoMovieKinematicsLinkTravel.IPlaces;
  /** Read each end of a positive span from the inside and an isolated instant from the right. */
  readonly interval: IAutoMovieMotionInterval;
  readonly findings: AutoMovieKinematicsClearanceMeasuring.IReading["findings"];
  readonly pairs: readonly AutoMovieKinematicsStatementMeasuring.ISolidPair[];
  /** Body of each link in the prepared rig order. */
  readonly owners: Int32Array;
}
